import sys

# Hack Assembly Language - Assembler
# Student K = 88
# Feature: Report invalid instructions with line numbers

DESTINATIONS = {
    "": "000", "M": "001", "D": "010", "MD": "011",
    "A": "100", "AM": "101", "AD": "110", "AMD": "111"
}

COMPUTATIONS = {
    "0": "0101010", "1": "0111111", "-1": "0111010",
    "D": "0001100", "A": "0110000", "!D": "0001101",
    "!A": "0110001", "-D": "0001111", "-A": "0110011",
    "D+1": "0011111", "A+1": "0110111", "D-1": "0001110",
    "A-1": "0110010", "D+A": "0000010", "D-A": "0010011",
    "A-D": "0000111", "D&A": "0000000", "D|A": "0010101",
    "M": "1110000", "!M": "1110001", "-M": "1110011",
    "M+1": "1110111", "M-1": "1110010", "D+M": "1000010",
    "D-M": "1010011", "M-D": "1000111", "D&M": "1000000",
    "D|M": "1010101"
}

JUMPS = {
    "": "000", "JGT": "001", "JEQ": "010", "JGE": "011",
    "JLT": "100", "JNE": "101", "JLE": "110", "JMP": "111"
}

SYMBOLS = {
    "SP": 0, "LCL": 1, "ARG": 2, "THIS": 3, "THAT": 4,
    "SCREEN": 16384, "KBD": 24576
}

for i in range(16):
    SYMBOLS[f"R{i}"] = i


def clean_line(line):
    return line.split("//")[0].strip().replace(" ", "")


def is_number(value):
    return value.isdigit()


def assemble(input_file):
    with open(input_file, "r") as file:
        source = file.readlines()

    instructions = []
    line_numbers = []
    for line_no, line in enumerate(source, start=1):
        cleaned = clean_line(line)
        if cleaned:
            instructions.append(cleaned)
            line_numbers.append(line_no)

    # PASS 1: Resolve labels
    rom_address = 0
    for instruction, line_no in zip(instructions, line_numbers):
        if instruction.startswith("(") and instruction.endswith(")"):
            label = instruction[1:-1]
            if not label or label in SYMBOLS:
                print(f"Line {line_no}: invalid instruction")
                return
            SYMBOLS[label] = rom_address
        else:
            rom_address += 1

    # PASS 2: Convert instructions
    machine_code = []
    next_variable = 16

    for instruction, line_no in zip(instructions, line_numbers):
        if instruction.startswith("("):
            continue

        try:
            if instruction.startswith("@"):
                symbol = instruction[1:]
                if not symbol:
                    raise ValueError

                if is_number(symbol):
                    address = int(symbol)
                else:
                    if symbol not in SYMBOLS:
                        SYMBOLS[symbol] = next_variable
                        next_variable += 1
                    address = SYMBOLS[symbol]

                if not 0 <= address <= 32767:
                    raise ValueError

                binary = format(address, "016b")

            else:
                if instruction.count("=") > 1 or instruction.count(";") > 1:
                    raise ValueError

                if "=" in instruction:
                    dest, rest = instruction.split("=")
                else:
                    dest, rest = "", instruction

                if ";" in rest:
                    comp, jump = rest.split(";")
                else:
                    comp, jump = rest, ""

                if dest not in DESTINATIONS:
                    raise ValueError
                if comp not in COMPUTATIONS:
                    raise ValueError
                if jump not in JUMPS:
                    raise ValueError

                binary = "111" + COMPUTATIONS[comp] + DESTINATIONS[dest] + JUMPS[jump]

            machine_code.append(binary)

        except (ValueError, IndexError):
            print(f"Line {line_no}: invalid instruction")
            return

    output_file = input_file.rsplit(".", 1)[0] + ".hack"
    with open(output_file, "w") as file:
        file.write("\n".join(machine_code) + "\n")

    print(f"Assembly successful: {output_file}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python assembler.py filename.asm")
    else:
        assemble(sys.argv[1])