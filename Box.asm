// Draw a 16-pixel-wide, 20-row box starting at screen row 88
// Starting screen address = 19200

(LOOP)
    @KBD
    D=M
    @DRAW
    D;JNE
    @ERASE
    0;JMP

(DRAW)
    @19200
    D=A
    @R13
    M=D
    @20
    D=A
    @R14
    M=D

(DRAW_LOOP)
    @R13
    A=M
    M=-1

    @R13
    D=M
    @32
    D=D+A
    @R13
    M=D

    @R14
    MD=M-1
    @DRAW_LOOP
    D;JGT

    @LOOP
    0;JMP

(ERASE)
    @19200
    D=A
    @R13
    M=D
    @20
    D=A
    @R14
    M=D

(ERASE_LOOP)
    @R13
    A=M
    M=0

    @R13
    D=M
    @32
    D=D+A
    @R13
    M=D

    @R14
    MD=M-1
    @ERASE_LOOP
    D;JGT

    @LOOP
    0;JMP