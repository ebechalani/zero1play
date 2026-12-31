// All car parks of the game, from the easiest to the hardest. They were made
// for it by a small program that shook vehicles together and looked at every position that can come of it.
// Only the stage reads this file. `jam.ts` explains the signs; the number says how many moves the shortest way has.

type Entry = readonly [moves: number, code: string];

const LEVELS: readonly (readonly Entry[])[] = [
  [
    [2, 'aca3D8'], [2, 'acA0da'], [2, 'add0Dg'], [3, 'adD4Db'],
    [3, 'acD2av'], [3, 'acdeDf'], [3, 'adDfDg'], [3, 'adA2dgar'],
    [3, 'acA3dhas'], [4, 'acD4D8df'], [4, 'acD2Aqdt'], [4, 'adD3alar'],
    [4, 'acD3dadh'], [4, 'adA3d9daAk'], [4, 'acA0d5d8akaq'], [5, 'acD5d8asay'],
    [5, 'adD3dadkAl'], [5, 'acA2dedgapar'], [5, 'adD4a8dbdfAp'], [5, 'adD9aadhdtaw'],
    [6, 'adDaDbdkas'], [6, 'acD2d9dbakav'], [6, 'add2A3dadhdm'], [6, 'adD3dbdcAlaw'],
  ],
  [
    [7, 'acD2daDfdiajaw'], [7, 'add1a2d9dhdkAr'], [7, 'acaaDgdhakdqdtax'], [7, 'aca1A3A6dadeamdtAv'],
    [8, 'ada1Dadhdkdlas'], [8, 'add2d3a4dbdfDn'], [8, 'acD4dbDfamdoAv'], [8, 'adD9dadbamdsauaw'],
    [8, 'acd2deDhaldoapdr'], [9, 'acD4A6dkamdtAv'], [9, 'adA1D4D9dbamAraw'], [9, 'adD4didjAkdrasav'],
    [9, 'acD3a4a6daDiAjamax'], [9, 'acd0a4a8aaDedgdhds'], [10, 'acDaAidpaqasax'], [10, 'adD0Dbdfdgdqdras'],
    [10, 'adD5dfdkamdoArAvay'], [10, 'adD0a7A9dhaidkaodt'], [11, 'adDadfdhAidqAray'], [11, 'acDaDiAjdpaqasay'],
    [11, 'acd8a9dbdgdjakaqdsAv'], [12, 'add3dfDgdjaqAx'], [12, 'aca0A3d9dadeaialDnAq'], [12, 'acd0d1a2a4D8daDialapdr'],
  ],
  [
    [13, 'add2d3a4dbdfajDndqar'], [13, 'aea2d6A7DaDddhakdras'], [13, 'acd0a2D8diamapdrdsAu'], [13, 'acd0a3A7aadfdgDhaidpAq'],
    [14, 'acA0D5d8a9dgdkDlas'], [14, 'aca2a4DbAialdoArAvay'], [14, 'acd1A3A8dbdfaidkamdoardtaw'], [15, 'acA1a4D8d9aaDhApAw'],
    [15, 'adD0a2a7D9dbdgaidkDnar'], [15, 'acd0a2a4D8A9Dfamdtauaw'], [16, 'aca0a2D8dfDgdoapaw'], [16, 'aeD0d7DadbaidkdpArAw'],
    [16, 'aed2d3a4DcDddgdhdldsdtauaw'], [17, 'acd1a2d4a8Dbdfdgaidr'], [17, 'ada0a2d4D5D6a7djAldrasAu'], [18, 'acA0d3d5D8dfamdodtAv'],
    [18, 'aca0d3a4a6daDhDiajalapdray'], [19, 'acd1A2D5dadedfaidmdoaqavAx'], [19, 'acd0a1d3d5d8dhDiajaldpasay'], [20, 'adA0d5A6Dadcdhdkaoasavax'],
    [20, 'aea0d5d6d7A8dgdhaidkdodsav'], [21, 'add3DadfaiDkdndparax'], [21, 'aca0a2D5D8dldmdoapavAx'], [22, 'ada0D3d4d6dbdiajaldqArAx'],
  ],
];

export const JAMS: readonly Entry[] = LEVELS.flat();
