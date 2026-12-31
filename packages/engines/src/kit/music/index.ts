/* Instruments and notes that every game can use. See the comments of each part. */
export { Drum, type DrumProps } from './Drum.tsx';
export { InstrumentPicture, PICTURED_INSTRUMENTS, type PicturedInstrument } from './InstrumentPicture.tsx';
export type { KeyState } from './KeyFace.tsx';
export { isBlack, letterOf, lookOf, MIDDLE_C, pitchOf, stepOf, useNoteNames, whiteKeys, type NoteLook } from './notes.ts';
export { Piano, type PianoProps } from './Piano.tsx';
export { NoteSign, type SignName } from './signs.tsx';
export type { Clef } from './clefs.ts';
export { Staff, type NoteState, type StaffNote, type StaffProps } from './Staff.tsx';
export { Xylophone, type XylophoneProps } from './Xylophone.tsx';
