/* Livelli aggiuntivi di Poldo HD, creati con editor.html.
   Ogni livello viene inserito nella partita dopo il livello base indicato da "after"
   (1 = Cucina, 2 = Giardino, 3 = Panetteria); il Banchetto resta sempre l'ultimo.
   Per togliere tutti i livelli aggiuntivi basta lasciare l'elenco vuoto: [] */
window.__POLDO_CUSTOM_LEVELS__ = [
 {
  "name": "Il Mercato all'Aperto",
  "tip": "Bancarelle a zig-zag: occhio al razzo tra i banchi e alla stalattite di cera!",
  "theme": "plain",
  "after": 2,
  "palette": {
   "sky": ["#ffe3c2", "#ff9a7a"],
   "far": "#f7c59f", "mid": "#e98a6b", "near": "#b85c4a",
   "top": "#9fe3d0", "side": "#2f8a7a", "line": "#1f5f55", "ladder": "#7a4a2a",
   "accent": "#ff6f61", "ink": "#3b1f2b"
  },
  "platforms": [
   [0, 660, 1280, 60],
   [60, 550, 200, 24], [330, 470, 200, 24], [620, 560, 180, 24],
   [880, 480, 200, 24], [1080, 370, 200, 24], [560, 380, 260, 24],
   [120, 330, 220, 24], [420, 240, 200, 24], [760, 250, 240, 24]
  ],
  "ladders": [
   [90, 550, 24, 110], [500, 470, 24, 190], [770, 560, 24, 100],
   [1040, 480, 24, 180], [1100, 370, 24, 290], [640, 380, 24, 180],
   [150, 330, 24, 220], [450, 240, 24, 230], [790, 250, 24, 130]
  ],
  "foods": [
   [330, 620, "carrot"], [960, 620, "apple"], [200, 510, "cheese"],
   [400, 430, "fish"], [720, 520, "donut"], [960, 440, "cake"],
   [1180, 330, "chicken"], [710, 340, "croissant"], [250, 290, "apple"],
   [540, 200, "cake"], [900, 210, "fish"], [940, 130, "donut"]
  ],
  "enemies": [
   { "x": 560, "y": 630, "min": 540, "max": 860, "type": "rat", "speed": 1.4 },
   { "x": 360, "y": 440, "min": 330, "max": 484, "type": "snail", "speed": 0.9 },
   { "x": 900, "y": 450, "min": 880, "max": 1000, "type": "rat", "speed": 1.2 },
   { "x": 590, "y": 335, "min": 570, "max": 770, "type": "ghost", "speed": 1.1, "float": true, "baseY": 335 },
   { "x": 150, "y": 285, "min": 130, "max": 290, "type": "bee", "speed": 1.6, "float": true, "baseY": 285 }
  ],
  "hazards": [
   ["spikes", 420, 660, 44], ["spikes", 880, 660, 44],
   ["flame", 228, 550, 28], ["flame", 970, 250, 28],
   ["rocket", 400, 520, 300, 860, 2.2],
   ["stalactite", 990, 504, 24, 34]
  ],
  "start": [40, 604],
  "door": [1195, 290, 62, 80],
  "hardExtra": [["spikes", 640, 660, 44]]
 }
];
