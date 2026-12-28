// The picture behind each map's name, on the game screen and the phones.
const sky = (top, low, ground, end) => `linear-gradient(${top}, ${low} 46%, ${ground} 47%, ${end})`;
export const LOOKS = {
  valley: sky('#7cc4f2', '#bfe6f8', '#58b04a', '#3d8f3b'),
  beach: 'linear-gradient(#8fdcf8 30%, #22b0d4 31% 58%, #ffe2a0 59%, #efc77a)',
  snow: sky('#3b2f7e', '#a878c4', '#f2f6ff', '#bccdf2'),
  space: 'radial-gradient(circle at 80% 20%, #ff9a5a 0 13%, transparent 14%), linear-gradient(140deg, #14093a, #5a1f9a 60%, #c93fa8)',
  canyon: sky('#4fa8e0', '#ffd9a0', '#d8743a', '#a8401f'),
  jungle: sky('#6fc8b0', '#d8f0b0', '#2f8a3a', '#14532a'),
  lava: sky('#1c0f1a', '#8a2a1a', '#ff7a1a', '#3a1418'),
  haunted: 'radial-gradient(circle at 78% 24%, #fff2c0 0 11%, transparent 12%), linear-gradient(#1a1440, #4a3a80 46%, #2c3a34 47%, #161f22)',
  city: 'repeating-linear-gradient(90deg, #ffd86a22 0 6%, transparent 6% 11%), linear-gradient(#0b1030, #3a2a78 55%, #ff4fa0 56% 58%, #1a1c34 59%)',
  harbor: 'linear-gradient(#ff8a5a, #ffd08a 40%, #2f7fa8 41% 62%, #7d8794 63%, #59616e)',
  farm: sky('#8fc8ee', '#fbe6b8', '#e0a43a', '#b0702a'),
  blossom: sky('#a8d8f8', '#ffe4ee', '#f58ab4', '#5fae5a'),
  candy: sky('#ff9ad0', '#ffe0f0', '#8ff0d0', '#ff7ab8'),
  reef: 'linear-gradient(#3fd8e0, #1480b8 50%, #0d3f80 76%, #e8c888 77%)',
  cloud: 'radial-gradient(circle at 20% 90%, #fff 0 22%, transparent 23%), radial-gradient(circle at 45% 100%, #fff 0 26%, transparent 27%), linear-gradient(#4f9af0, #ffd8c8)',
  crystal: 'linear-gradient(120deg, #140f38 30%, #2fd0d8 31% 36%, #1c1650 37% 58%, #c05aff 59% 65%, #140f38 66%)',
};
