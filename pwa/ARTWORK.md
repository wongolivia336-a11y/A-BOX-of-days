# 给未来的巧克力

新版回到 V5 的轻彩铅和留白。轮廓用深浅不一的细线刻画，纸纹保留在糖纸和巧克力表面。日子没有到的时候，格子里是粉、绿、蓝三色细格纹。题签和纸条用相同颜色的蝴蝶结和纸胶带呼应。

- `public/assets/pencil-bonbons.webp` 是用内置图像生成工具制作的十二颗巧克力插画，按四列三行排版，同一颗巧克力用于盒历、拆纸和回味。
- `pencil-box.webp`、`tea-time.webp`、`silk-ribbon.webp` 和 `clover-cloud.webp` 来自已有的小猫、盒盖和两侧手绘素材，压缩为透明 WebP。
- `public/paper.js` 用 Canvas 2D 在巧克力前后绘制金色衬纸、折边、锯齿压纹和四叶草封口。上下折边各分为 24 条，逐帧投影，拖动时根据角度计算露出的背面和高光。手势和松手后的回弹由 `public/ritual.js` 控制。

## 巧克力插画的最终提示词

Use case: illustration-story, art assets for a delicate colored pencil advent calendar. A clean die-cut sprite sheet on TRANSPARENT background, landscape 4:3. Exactly twelve tiny different chocolate pralines, top view. Perfect rectangular grid, FOUR columns and THREE rows, evenly spaced. Each bonbon centered in its own invisible square with 14 percent generous padding all around, fully isolated and the same relative size. There must be space between them. Soft Japanese zakka stationery mood. Delicate waxy COLORED PENCIL on creamy white drawing paper, soft feathered edges with darker pencil lines here and there, lovely fine hatching, tiny white flecks, hand drawn crayon highlights, airy, cute, tender. Very clear and readable rounded silhouettes like tiny stickers without borders. Light warm milk chocolate, delicate pink, cream, pale pistachio, periwinkle. EACH is clearly a piece of chocolate with slightly darker cocoa sides, one tiny iconic topping. Row 1: a square of milk chocolate with piped ivory four-leaf clover, a round ivory bonbon with a pale pink icing bow, a scalloped milk chocolate with pale diagonal icing stripes, a little pink heart with sugar dots. Row 2: pistachio square with white bell flowers, smiling dark cocoa cat head bonbon with whiskers, a round white daisy praline with a yellow center and milk chocolate edge, a small shell-shaped caramel chocolate. Row 3: little square bonbon decorated with a pastel blue checkerboard in icing, pink strawberry truffle with red dots, dark chocolate heart with a tiny butter-yellow star, a milk chocolate square with a piped twig and ivory leaves. No text, no frame, no grid lines, no floating items or loose crumbs, no packaging or papers, no cast shadows, no realism or 3d graphics. NOT painterly thick paint, keep thin soft colored-pencil texture.

---

# 花园版插画与印刷质感

这版取材于两张参考画中花朵与毛发的边缘处理。猫的轮廓融入花瓣，眼线、鼻尖和封口的细节保持清楚。下面的词可用于后续选图与沟通。

- **虚实边缘（lost and found edges）**。相邻色块在部分边缘融合，眼睛沿着留下的几段实线补全轮廓。
- **干刷（dry brush）与薄擦（scumbling）**。较干的笔刷擦过粗纸，色层间透出底色。
- **水粉（gouache）与哑光印刷质感**。用不透明的色块和细小颗粒呈现纸面。按钮、日期和小字保持清楚。
- **有限色盘（limited palette）**。以酒红、橄榄绿、灰紫和奶油色串起画面。金色集中在盒盖边线、糖纸内衬和星点。

## 资源

内置 ImageGen 生成了三幅原始插画。网页使用经过尺寸优化的 [盒盖](public/assets/garden-lid.webp)、[十二颗巧克力](public/assets/bonbons.webp) 和 [花束与猫](public/assets/keepsakes.webp)。巧克力按四列三行排布，花束和小猫各占一半。纸纹由 [SVG](public/assets/grain.svg) 预渲染为 [平铺纹理](public/assets/paper-grain.webp)。[糖纸](public/ritual.js) 使用独立的 SVG 折面，连续改变折痕位置、内衬和阴影。

## 生成提示词

### 盒盖

Use case: illustration-story. Create a NEW original image for the lid of an artisanal chocolate calendar, just a full bleed horizontal art print, landscape ratio 3:2. No text or design mockup. In a secret garden an adorably plump fluffy silvery lavender-grey cat with pointed ears and a tiny carmine ribbon at its neck is asleep, cuddled against a large loose blush-pink peony. Center of image is its face with two precise dark sleepy curved eyelids and a tiny dark nose, little white front paws folded under its face. Wide curved tail. One tiny foil-wrapped pale pink chocolate with twisted ends by its paw. The cat fills the middle 60 percent, big and simple, readable at thumbnail size. Around it energetic cropped dog-roses, cream anemones and handpainted leaves on a deep moss/olive green field. Touches of vermilion on pink, creamy light and deep aubergine. A couple of off-white small four point stars. Intimate, witty, tender, naive, poetic. A sophisticated independent Japanese picture book print. Handmade physical painting, bold flat composition, visible broad dry brush marks of opaque gouache on toothy paper, scumbling, velvety chalky translucent passages, edges of forms dissolving into each other and reappearing, tiny ink details in sharp focus. Tactile matte print with subtly misregistered layers. Keep shapes loose, graphic and imperfect. Avoid realistic fur, vector cartoons, generic digital children's illustration, glossy 3D, typography, borders, signatures, humans, excessive detail. Art all the way to the edges.

### 巧克力

Use case: illustration-story, production sprite sheet for a chocolate calendar. An immaculate regular GRID of 12 individual small gourmet decorated artisan bonbons. TRANSPARENT background. Landscape aspect ratio 4:3. Exactly FOUR columns by THREE rows, same spacing horizontal and vertical, like twelve carefully placed little stickers each centered in an invisible SQUARE. Absolute top-down view. Very generous TRANSPARENT gutters around each object, each sweet occupies 72 percent of its own square, no object overlaps the next or touches the frame. The 12 bonbons have different shapes and colours. Each single one is a plump petite chocolate bonbon with a painted detail. First row: dark chocolate heart with a tiny painted cream star, round blush pink truffle with a bright red cherry motif, square pistachio bonbon decorated with a white daisy, dark chocolate round with a lavender diagonal drizzle. Second row: square ivory ganache with a red ribbon motif in icing, milk chocolate scalloped shell, pink chocolate heart with a tiny daisy, dark chocolate square topped with a golden crescent. Third row: raspberry bonbon with a green leaf, pale lavender round decorated with a dark flower, milk chocolate with almond slivers, matcha green heart with a cream icing swirl. They ALL look delicious and chunky. Think naive Japanese picture book, cute but elegant. Lovely matte gouache impasto and crayon on grainy paper, vivid tactile dry brush strokes, uneven painterly contours, soft chalky highlights on top left, rich dark cocoa on the sides, lush rose, warm burnt umber, olive, lavender palette. Graphic simple shapes, great readability as tiny icons. NO lettering, NO labels, no packaging, no grid lines, no extra loose anything, NO frame, no cast shadows, no vector, no photorealism, no digital 3D.

### 花束和猫

Use case: illustration-story. Draw a pair of separate decorative paintings on one wide horizontal transparent sheet 2:1 ratio, two equal square cells, for a beautifully printed illustrated anthology about little daily joys. Transparent background. Each motif entirely inside its own half with clear 10 percent margins and abundant space between them, no overlapping. LEFT square: a tiny bouquet of one large blush pink poppy with a dark aubergine centre and two little cream flowers, airy moss green leaves, a loose wine red ribbon bow around the stems, leaning gracefully to the right. A few star-shaped specks of gold. RIGHT square: an adorable plump sleepy lavender grey kitten with two tiny curved dark eyelids and a tiny nose, a narrow scarlet bow at its neck, sitting on a closed antique olive-green rectangular chocolate gift box tied with a rose pink ribbon, its tail curling down the right side; two floating tiny golden four point stars and a tiny pink blossom. Bold simple affectionate shapes. Sophisticated independent Japanese picture book print. Visible broad painterly strokes of matte gouache on cold press paper, powdery dry scumbling, soft smudgy passages with crisp little ink details. Limited soft palette of dusky lavender, moss olive, cream, muted carmine and wild rose pink. Unpainted space is clean transparent. Two isolated paintings, no card, no frames, no logos, NO LETTERING, no 3D render, no gradients, no white outline, no cartoon outline, no hard shadows.
