
"use strict";

// ============================================
// HACK COMPUTER - BOX DRAWING SIMULATOR
// Student: Tulip Dahiya
// Roll Number: 2501730388
// K = 88
// ============================================

// PROJECT PARAMETERS

const SCREEN_START = 16384;
const SCREEN_WIDTH = 512;
const SCREEN_HEIGHT = 256;
const WORDS_PER_ROW = 32;

const KEYBOARD_ADDRESS = 24576;
const BOX_START = 19200;
const BOX_ROWS = 20;

// ============================================
// YOUR ACTUAL 52 HACK MACHINE INSTRUCTIONS
// ============================================

const MACHINE_CODE = `
0110000000000000
1111110000010000
0000000000000110
1110001100000101
0000000000011101
1110101010000111
0100101100000000
1110110000010000
0000000000001101
1110001100001000
0000000000010100
1110110000010000
0000000000001110
1110001100001000
0000000000001101
1111110000100000
1110111010001000
0000000000001101
1111110000010000
0000000000100000
1110000010010000
0000000000001101
1110001100001000
0000000000001110
1111110010011000
0000000000001110
1110001100000001
0000000000000000
1110101010000111
0100101100000000
1110110000010000
0000000000001101
1110001100001000
0000000000010100
1110110000010000
0000000000001110
1110001100001000
0000000000001101
1111110000100000
1110101010001000
0000000000001101
1111110000010000
0000000000100000
1110000010010000
0000000000001101
1110001100001000
0000000000001110
1111110010011000
0000000000100101
1110001100000001
0000000000000000
1110101010000111
`.trim().split(/\s+/);

// ============================================
// DOM ELEMENTS
// ============================================

const canvas = document.getElementById("hackScreen");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

// ============================================
// CPU AND MEMORY
// ============================================

// Hack RAM: 32K words, each 16 bits
let ram = new Uint16Array(32768);

// CPU registers
let A = 0;
let D = 0;
let PC = 0;

// CPU diagnostics
let cpuCycles = 0;
let inputEvents = 0;
let lastALUOutput = 0;
let lastRAMAddress = 0;

// Simulator controls
let running = false;
let paused = false;
let locked = false;
let keyPressed = false;

let animationId = null;

// ============================================
// 16-BIT HELPER FUNCTIONS
// ============================================

function to16(value) {
    return value & 0xFFFF;
}

function signed16(value) {
    value &= 0xFFFF;

    return value & 0x8000
        ? value - 65536
        : value;
}

function getBit(value, position) {
    return (value >> position) & 1;
}

// ============================================
// HACK ALU
// ============================================

function calculateALU(x, y, instruction) {

    // Extract ALU control bits from
    // the original 16-bit instruction.

    const zx = getBit(instruction, 11);
    const nx = getBit(instruction, 10);
    const zy = getBit(instruction, 9);
    const ny = getBit(instruction, 8);
    const f  = getBit(instruction, 7);
    const no = getBit(instruction, 6);

    x = to16(x);
    y = to16(y);

    // Zero x
    if (zx) {
        x = 0;
    }

    // Negate x
    if (nx) {
        x = to16(~x);
    }

    // Zero y
    if (zy) {
        y = 0;
    }

    // Negate y
    if (ny) {
        y = to16(~y);
    }

    let out;

    // Addition or AND
    if (f) {
        out = to16(x + y);
    } else {
        out = to16(x & y);
    }

    // Negate output
    if (no) {
        out = to16(~out);
    }

    return {
        out: out,
        zr: out === 0 ? 1 : 0,
        ng: getBit(out, 15)
    };
}

// ============================================
// HACK JUMP LOGIC
// ============================================

function shouldJump(jump, output) {

    const value = signed16(output);

    const jlt = getBit(jump, 2);
    const jeq = getBit(jump, 1);
    const jgt = getBit(jump, 0);

    return (
        (jlt && value < 0) ||
        (jeq && value === 0) ||
        (jgt && value > 0)
    );
}

// ============================================
// EXECUTE ONE CPU INSTRUCTION
// ============================================

function executeInstruction() {

    if (PC < 0 || PC >= MACHINE_CODE.length) {

        running = false;
        paused = false;

        updateDashboard();

        return;
    }

    const instruction = parseInt(
        MACHINE_CODE[PC],
        2
    );

    // Save old register values.
    // Hack CPU operations use the old A value
    // for memory addressing and jump decisions.

    const oldA = A;
    const oldD = D;

    // ----------------------------------------
    // A-INSTRUCTION
    // ----------------------------------------

    if (getBit(instruction, 15) === 0) {

        A = instruction & 0x7FFF;

        PC = (PC + 1) & 0x7FFF;

        cpuCycles++;

        lastALUOutput = 0;
        lastRAMAddress = A;

        return;
    }

    // ----------------------------------------
    // C-INSTRUCTION
    // ----------------------------------------

    const dest = (instruction >> 3) & 0x07;
    const jump = instruction & 0x07;

    // a bit selects A register or RAM[A].
    // Instruction bit 12 = a bit.

    const useMemory = getBit(instruction, 12) === 1;

    const memoryAddress = oldA & 0x7FFF;

    const y = useMemory
        ? ram[memoryAddress]
        : oldA;

    // Execute ALU using the complete instruction.

    const result = calculateALU(
        oldD,
        y,
        instruction
    );

    const output = result.out;

    lastALUOutput = signed16(output);
    lastRAMAddress = memoryAddress;

    // ----------------------------------------
    // DESTINATION M
    // ----------------------------------------

    if (getBit(dest, 0)) {

        // Keyboard memory is read-only.
        if (memoryAddress !== KEYBOARD_ADDRESS) {

            ram[memoryAddress] = output;
        }
    }

    // ----------------------------------------
    // DESTINATION A
    // ----------------------------------------

    if (getBit(dest, 2)) {

        A = output;
    }

    // ----------------------------------------
    // DESTINATION D
    // ----------------------------------------

    if (getBit(dest, 1)) {

        D = output;
    }

    // ----------------------------------------
    // PROGRAM COUNTER
    // ----------------------------------------

    if (shouldJump(jump, output)) {

        PC = oldA & 0x7FFF;

    } else {

        PC = (PC + 1) & 0x7FFF;
    }

    cpuCycles++;
}

// ============================================
// DRAW SCREEN USING SCREEN RAM
// ============================================

function drawScreen() {

    ctx.fillStyle = "white";

    ctx.fillRect(
        0,
        0,
        SCREEN_WIDTH,
        SCREEN_HEIGHT
    );

    ctx.fillStyle = "black";

    for (let row = 0; row < SCREEN_HEIGHT; row++) {

        for (let word = 0; word < WORDS_PER_ROW; word++) {

            const address =
                SCREEN_START + row * WORDS_PER_ROW + word;

            const value = ram[address];

            if (value === 0) continue;

            for (let bit = 0; bit < 16; bit++) {

                if (getBit(value, bit)) {

                    const x = word * 16 + bit;

                    ctx.fillRect(x, row, 1, 1);
                }
            }
        }
    }
}

// ============================================
// CHECK BOX STATE
// ============================================

function isBoxVisible() {

    for (let row = 0; row < BOX_ROWS; row++) {

        const address =
            BOX_START + row * WORDS_PER_ROW;

        if (ram[address] !== 0) {
            return true;
        }
    }

    return false;
}

// ============================================
// UPDATE DASHBOARD
// ============================================

function updateDashboard() {

    $("status").textContent =
        running
            ? "Running"
            : paused
                ? "Paused"
                : PC >= MACHINE_CODE.length
                    ? "Completed"
                    : "Ready";

    $("keyboard").textContent =
        ram[KEYBOARD_ADDRESS] === 0
            ? "0 (Released)"
            : ram[KEYBOARD_ADDRESS] + " (Pressed)";

    $("dRegister").textContent =
        signed16(D) +
        " (0x" +
        D.toString(16).padStart(4, "0").toUpperCase() +
        ")";

    $("aRegister").textContent =
        A +
        " (0x" +
        A.toString(16).padStart(4, "0").toUpperCase() +
        ")";

    $("pcRegister").textContent = PC;

    $("cpuCycles").textContent = cpuCycles;

    $("cycles").textContent = inputEvents;

    $("aluOutput").textContent = lastALUOutput;

    $("ramAddress").textContent = lastRAMAddress;

    $("startAddress").textContent =
        "19200 (Row 88)";

    $("endAddress").textContent =
        "19808 (Row 107)";

    $("boxState").textContent =
        isBoxVisible()
            ? "Drawn (Black)"
            : "Cleared (White)";

    $("keyLock").textContent =
        locked ? "Locked" : "Unlocked";
}

// ============================================
// CPU EXECUTION ENGINE
// ============================================

function runFrame() {

    if (!running || paused) return;

   const instructionsPerFrame = 20;

    for (
        let i = 0;
        i < instructionsPerFrame;
        i++
    ) {

        if (!running || paused) break;

        if (PC >= MACHINE_CODE.length) {

            running = false;
            break;
        }

        executeInstruction();
    }

    drawScreen();
    updateDashboard();

    if (running && !paused) {

        animationId = requestAnimationFrame(runFrame);
    }
}

// ============================================
// RUN SIMULATOR
// ============================================

function startSimulator() {

    if (running) return;

    if (PC >= MACHINE_CODE.length) {

        resetSimulator();
    }

    paused = false;
    running = true;

    runFrame();
}

// ============================================
// PAUSE / RESUME
// ============================================

function pauseSimulator() {

    if (running) {

        running = false;
        paused = true;

        if (animationId !== null) {

            cancelAnimationFrame(animationId);
            animationId = null;
        }

    } else {

        startSimulator();
    }

    updateDashboard();
}

// ============================================
// SINGLE STEP EXECUTION
// ============================================

function stepSimulator() {

    running = false;
    paused = true;

    if (animationId !== null) {

        cancelAnimationFrame(animationId);
        animationId = null;
    }

    if (PC < MACHINE_CODE.length) {

        executeInstruction();
    }

    drawScreen();
    updateDashboard();
}

// ============================================
// RESET COMPUTER
// ============================================

function resetSimulator() {

    running = false;
    paused = false;

    if (animationId !== null) {

        cancelAnimationFrame(animationId);
        animationId = null;
    }

    ram = new Uint16Array(32768);

    A = 0;
    D = 0;
    PC = 0;

    cpuCycles = 0;
    inputEvents = 0;

    lastALUOutput = 0;
    lastRAMAddress = 0;

    keyPressed = false;

    drawScreen();
    updateDashboard();
}

// ============================================
// KEYBOARD INPUT
// ============================================

function pressKey(value = 65) {

    if (locked || keyPressed) return;

    keyPressed = true;

    ram[KEYBOARD_ADDRESS] = value;

    inputEvents++;

    updateDashboard();
}

function releaseKey() {

    if (!keyPressed) return;

    keyPressed = false;

    ram[KEYBOARD_ADDRESS] = 0;

    updateDashboard();
}

// ============================================
// PHYSICAL KEYBOARD CONTROLS
// ============================================

document.addEventListener("keydown", function(event) {

    if (event.repeat) return;

    if (
        event.target.tagName === "INPUT" ||
        event.target.tagName === "TEXTAREA"
    ) {
        return;
    }

    const key = event.key.toLowerCase();

    if (key === "p") {

        pauseSimulator();
        return;
    }

    if (key === "l") {

        toggleLock();
        return;
    }

    event.preventDefault();

    pressKey(event.keyCode || 65);
});

document.addEventListener("keyup", function(event) {

    const key = event.key.toLowerCase();

    if (key === "p" || key === "l") return;

    releaseKey();
});

// ============================================
// HOLD BUTTON
// ============================================

const holdButton = $("holdButton");

holdButton.addEventListener("pointerdown", function(event) {

    event.preventDefault();

    holdButton.setPointerCapture(event.pointerId);

    pressKey(65);
});

holdButton.addEventListener("pointerup", releaseKey);

holdButton.addEventListener("pointercancel", releaseKey);

holdButton.addEventListener("lostpointercapture", releaseKey);

// ============================================
// LOCK / UNLOCK
// ============================================

function toggleLock() {

    locked = !locked;

    if (locked) {

        releaseKey();
    }

    $("lockButton").textContent =
        locked
            ? "🔓 Unlock Controls (L)"
            : "🔒 Lock Box Drawn (L)";

    updateDashboard();
}

// ============================================
// BUTTON EVENTS
// ============================================

$("runButton").addEventListener(
    "click",
    startSimulator
);

$("pauseButton").addEventListener(
    "click",
    pauseSimulator
);

$("stepButton").addEventListener(
    "click",
    stepSimulator
);

$("resetButton").addEventListener(
    "click",
    resetSimulator
);

$("lockButton").addEventListener(
    "click",
    toggleLock
);

// ============================================
// INITIALIZE COMPUTER
// ============================================

drawScreen();
updateDashboard();
