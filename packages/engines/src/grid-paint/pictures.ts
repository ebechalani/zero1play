// Small pictures of squares, drawn with the letters of the colours. A dot stays empty.
// Those for the mirror name only the half that is drawn: the other one is its image.
import type { NameKey } from './names.ts';

export interface Picture {
  name: NameKey;
  rows: string[];
}

/** To copy. */
export const PICTURES: Record<string, Picture> = {
  /* 3 to 4 squares */
  'candle-3': { name: 'candle', rows: ['.y.', '.r.', '.r.'] },
  'heart-3': { name: 'heart', rows: ['r.r', 'rrr', '.r.'] },
  'one-4': { name: 'one', rows: ['.y.', 'yy.', '.y.', 'yyy'] },
  'flower-3': { name: 'flower', rows: ['.k.', 'kyk', '.k.'] },
  'house-3': { name: 'house', rows: ['.r.', 'rrr', 'y.y'] },
  'zero-4': { name: 'zero', rows: ['.bb.', 'b..b', 'b..b', '.bb.'] },
  'car-4': { name: 'car', rows: ['.tt.', 'tttt', 'i..i'] },
  'fish-4': { name: 'fish', rows: ['o.oo', 'oooi', 'o.oo'] },
  'boat-4': { name: 'boat', rows: ['..y.', '.yy.', 'wwww', '.ww.'] },
  'mushroom-4': { name: 'mushroom', rows: ['.rr.', 'rrrr', '.ww.', '.ww.'] },
  'tree-4': { name: 'tree', rows: ['.gg.', 'gggg', '.gg.', '.ww.'] },
  'apple-4': { name: 'apple', rows: ['..g.', 'rrrr', 'rrrr', '.rr.'] },

  /* 5 squares */
  'heart-5': { name: 'heart', rows: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'] },
  'key-5': { name: 'key', rows: ['.yyy.', '.y.y.', '.yyy.', '..y..', '..yy.'] },
  'umbrella-5': { name: 'umbrella', rows: ['..p..', '.ppp.', 'ppppp', '..w..', '.ww..'] },
  'fir-5': { name: 'tree', rows: ['..g..', '.ggg.', '..g..', 'ggggg', '..w..'] },
  'boat-5': { name: 'boat', rows: ['..r..', '..rr.', '..rrr', 'wwwww', '.www.'] },
  'crown-5': { name: 'crown', rows: ['y.y.y', 'yyyyy', 'yryry', 'yyyyy'] },
  'tulip-5': { name: 'tulip', rows: ['k.k.k', 'kkkkk', '.kkk.', 'g.g.g', '.ggg.'] },
  'mushroom-5': { name: 'mushroom', rows: ['.rrr.', 'ryrrr', 'rrryr', '..w..', '.www.'] },
  'fish-5': { name: 'fish', rows: ['r.oo.', 'rrooi', 'rrooo', 'r.oo.'] },
  'car-5': { name: 'car', rows: ['.bbb.', '.tbt.', 'bbbbb', '.i.i.'] },
  'apple-5': { name: 'apple', rows: ['..wg.', '.rrr.', 'rrrrr', 'rrrrr', '.r.r.'] },
  'ice-5': { name: 'iceCream', rows: ['.kkk.', 'kkykk', 'kykkk', '.www.', '..w..'] },
  'flower-5': { name: 'flower', rows: ['..k..', '.kyk.', '..k..', 'g.g.g', '.ggg.'] },
  'house-5': { name: 'house', rows: ['..r..', '.rrr.', 'rrrrr', '.yyy.', '.ywy.'] },
  'duck-5': { name: 'duck', rows: ['..yy.', '..yio', 'y.yy.', 'yyyy.', '.yyy.'] },
  'smile-5': { name: 'face', rows: ['.yyy.', 'yiyiy', 'yyyyy', 'yrrry', '.yyy.'] },
  'cat-5': { name: 'cat', rows: ['o...o', 'ooooo', 'oioio', 'ookoo', '.ooo.'] },
  'robot-5': { name: 'robot', rows: ['..r..', 'bbbbb', 'bybyb', 'bbbbb', '.b.b.'] },
  'ladybird-5': { name: 'ladybird', rows: ['.iii.', 'rrirr', 'ririr', 'rrirr', '.rir.'] },
  'butterfly-5': { name: 'butterfly', rows: ['pp.pp', 'pkikp', '..i..', 'pkikp', 'pp.pp'] },

  /* 7 to 8 squares. More of them are in the mirror pictures below. */
  'key-8': { name: 'key', rows: ['.yyy....', 'yy.yy...', 'y.r.yyyy', 'yy.yy.yy', '.yyy....'] },
  'digits-8': { name: 'digits', rows: ['.y...bb.', 'yy..b..b', '.y..b..b', '.y..b..b', '.y..b..b', '.y..b..b', 'yyy..bb.'] },
  'whale-8': { name: 'whale', rows: ['t.t.....', '.t...b.b', '.bbb..b.', 'bbbbb.b.', 'bibbbbb.', 'bbbbbbb.', '.yyyyy..'] },
  'ship-8': { name: 'boat', rows: ['...wr...', '...wrr..', '...wrrr.', '...w....', 'oooooooo', '.oooooo.', 'bbbbbbbb'] },
  'car-8': { name: 'car', rows: ['..bbbb..', '.bttbtb.', '.bttbttb', 'bbbbbbbb', 'ybbbbbbb', 'biibbiib', '.ii..ii.'] },
  'dino-8': { name: 'dinosaur', rows: ['....ggg.', '....gigg', '....gggg', 'g..ggo..', 'gggggoo.', '.ggggo..', '..g.g...', '..g.g...'] },
  'train-8': { name: 'train', rows: ['rrr..i..', 'rtr..i..', 'rtr.rrr.', 'rrrrrrrr', 'rrrrrrrr', 'yyyyyyyy', '.ii..ii.'] },
  'duck-8': { name: 'duck', rows: ['...yyy..', '...yiyoo', '...yyy..', 'y..yyy..', 'yyyyyyy.', 'yyooyyy.', '.yyyyy..', 'bbbbbbbb'] },
  'fish-8': { name: 'fish', rows: ['...ooo..', 'r.oyooo.', 'rroyooio', 'rroyoooo', 'rroyoooo', 'r.oyooo.', '...ooo..'] },
};

/** The left half of a picture. The mirror stands upright. */
export const LEFT_HALVES: Record<string, Picture> = {
  /* 4 squares wide */
  'zero-m4': { name: 'zero', rows: ['.b', 'b.', 'b.', '.b'] },
  'heart-m4': { name: 'heart', rows: ['r.', 'rr', 'rr', '.r'] },
  'mushroom-m4': { name: 'mushroom', rows: ['.r', 'rr', '.w', '.w'] },
  'crown-m4': { name: 'crown', rows: ['y.', 'yy', 'yr', 'yy'] },
  'tree-m4': { name: 'tree', rows: ['.g', 'gg', '.g', '.w'] },
  'smile-m4': { name: 'face', rows: ['b.', '..', 'r.', '.r'] },

  /* 6 squares */
  'trophy-m6': { name: 'trophy', rows: ['yyy', 'yyy', '.yy', '..y', '..y', '.yy'] },
  'heart-m6': { name: 'heart', rows: ['rr.', 'rrr', 'rrr', '.rr', '..r'] },
  'crown-m6': { name: 'crown', rows: ['y.y', 'yyy', 'yry', 'yyy'] },
  'flower-m6': { name: 'flower', rows: ['.kk', 'kky', 'kky', '.kk', 'g.g', '.gg'] },
  'house-m6': { name: 'house', rows: ['..r', '.rr', 'rrr', '.yy', '.yw', '.yw'] },
  'smile-m6': { name: 'face', rows: ['.yy', 'yyy', 'yiy', 'yyy', 'yyr', '.yy'] },
  'rocket-m6': { name: 'rocket', rows: ['..r', '.rr', '.ty', '.tt', 'rtt', '..y'] },
  'robot-m6': { name: 'robot', rows: ['..r', 'bbb', 'byb', 'bbb', '.bb', '.b.'] },
  'butterfly-m6': { name: 'butterfly', rows: ['pp.', 'pki', 'ppi', '.ki', 'pki', 'pp.'] },

  /* 8 squares */
  'present-m8': { name: 'present', rows: ['.rr.', '..rr', 'pppr', 'pppr', 'rrrr', 'pppr', 'pppr'] },
  'heart-m8': { name: 'heart', rows: ['.rr.', 'rkkr', 'rkkk', 'rkkk', '.rkk', '..rk', '...r'] },
  'crown-m8': { name: 'crown', rows: ['r..t', 'y..y', 'yy.y', 'yyyy', 'yryt', 'yyyy'] },
  'flower-m8': { name: 'flower', rows: ['..kk', '.kkk', 'kkyy', 'kkyy', '.kkk', '...g', 'gg.g', '.ggg'] },
  'tree-m8': { name: 'tree', rows: ['..gg', '.ggg', 'ggrg', 'gggg', 'grgg', '.ggr', '...w', '..ww'] },
  'strawberry-m8': { name: 'strawberry', rows: ['...g', '.ggg', 'rrgr', 'ryrr', 'rrry', '.rrr', '..yr', '...r'] },
  'smile-m8': { name: 'face', rows: ['..yy', '.yyy', 'yyiy', 'yyiy', 'yyyy', 'yryy', '.yrr', '..yy'] },
  'cat-m8': { name: 'cat', rows: ['o...', 'oo..', 'oooo', 'oogo', 'oogo', 'oook', '.ooo', '..oo'] },
  'frog-m8': { name: 'frog', rows: ['.gg.', 'gyig', 'gggg', 'gggg', 'grrr', 'gggg', '.ggg', 'gg..'] },
  'house-m8': { name: 'house', rows: ['...r', '..rr', '.rrr', 'rrrr', '.yyy', '.yty', '.yyw', '.yyw'] },
  'rocket-m8': { name: 'rocket', rows: ['...r', '..rr', '..bb', '..by', '..bb', '.rbb', 'rrbb', '...o'] },
  'butterfly-m8': { name: 'butterfly', rows: ['..i.', 'pp.i', 'pkpi', 'pyki', 'pppi', '.kki', 'kyki', '.kk.'] },
  'robot-m8': { name: 'robot', rows: ['...r', '.bbb', '.byb', '.bbb', '..tt', 'tttt', 't.tt', '..b.'] },
  'owl-m8': { name: 'owl', rows: ['w...', 'wwww', 'wyyw', 'wyiw', 'wwwo', 'wwow', 'wowo', '.www'] },
};

/** The upper half. The mirror lies like a lake, and the picture stands on its shore. */
export const UPPER_HALVES: Record<string, Picture> = {
  'mountains-w8': { name: 'mountains', rows: ['..p.....', '.ppp..t.', 'pppppttt', 'gggggggg'] },
  'boat-w8': { name: 'boat', rows: ['...yr...', '..yyrr..', '.yyyrrr.', 'wwwwwwww'] },
  'duck-w8': { name: 'duck', rows: ['...yy...', '...yio..', 'yyyyy...', '.yyyy...'] },
  'castle-w8': { name: 'castle', rows: ['k..kk..k', 'pp.pp.pp', 'pyppppyp', 'pppwwppp'] },
  'house-w8': { name: 'house', rows: ['.rr..gg.', 'rrrrgggg', 'yyyy.gg.', 'yywy.ww.'] },
};
