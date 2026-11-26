
// Dropdown menus
function toggleMenu(id) {
    document.querySelectorAll(".dropdown").forEach(menu => {
        if (menu.id !== id) {
            menu.style.display = "none";
        }
    });

    const menu = document.getElementById(id);
    menu.style.display =
        menu.style.display === "block" ? "none" : "block";
}

// Close dropdowns when clicking outside
document.addEventListener("click", function (event) {
    if (!event.target.closest(".nav-item")) {
        document.querySelectorAll(".dropdown").forEach(menu => {
            menu.style.display = "none";
        });
    }
});

// Dashboard section information
const sections = {
    cpu: {
        title: "CPU",
        text: "The Central Processing Unit executes Hack machine instructions and coordinates the computer's operations."
    },
    memory: {
        title: "Memory",
        text: "Memory combines RAM, screen memory and keyboard input to support the Hack computer."
    },
    computer: {
        title: "Computer",
        text: "The Computer chip integrates the CPU, memory and input/output components."
    },
    assembler: {
        title: "Python Assembler",
        text: "The two-pass assembler translates Hack assembly language instructions into binary machine code."
    },
    programs: {
        title: "Test Programs",
        text: "The project includes test programs such as Add, Max, Rect and Pong to check assembler output."
    },
    errors: {
        title: "Error Handling",
        text: "The assembler checks invalid instructions and reports errors with their line numbers."
    },
    box: {
        title: "Box Program",
        text: "The Box program draws a 16-pixel-wide, 20-row rectangle starting at screen row 88 for roll number 2501730388."
    },
    output: {
        title: "Screen Output",
        text: "The Hack screen demonstration represents the rectangle drawn by the Box program. This browser display is a visual demo, not a live CPU emulator."
    }
};

function showSection(section) {
    const details = sections[section];

    if (details) {
        document.getElementById("detailTitle").textContent = details.title;
        document.getElementById("detailText").textContent = details.text;
    }

    document.querySelectorAll(".dropdown").forEach(menu => {
        menu.style.display = "none";
    });
}

// Prevent dropdown links from jumping to the top
document.querySelectorAll(".dropdown a").forEach(link => {
    link.addEventListener("click", event => event.preventDefault());
});

// Hack screen demonstration
const canvas = document.getElementById("hackScreen");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("screenStatus");

function clearScreen() {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    statusText.textContent = "WAITING FOR INPUT";
}

function drawBox() {
    clearScreen();

    ctx.fillStyle = "black";

    // Roll number 2501730388: K = 88
    // Width = 16 pixels, height = 20 rows
    // Starting row = 88
    ctx.fillRect(0, 88, 16, 20);

    statusText.textContent = "BOX DISPLAYED";
}

clearScreen();

// Hold the button to draw
const drawButton = document.getElementById("drawButton");

drawButton.addEventListener("mousedown", drawBox);
drawButton.addEventListener("mouseup", clearScreen);
drawButton.addEventListener("mouseleave", clearScreen);
drawButton.addEventListener("touchstart", event => {
    event.preventDefault();
    drawBox();
});
drawButton.addEventListener("touchend", clearScreen);

// Keyboard demonstration
document.addEventListener("keydown", drawBox);
document.addEventListener("keyup", clearScreen);

// Reset screen
document.getElementById("resetButton").addEventListener("click", clearScreen);
