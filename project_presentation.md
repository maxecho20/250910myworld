# 《我的世界：永恒的栖息地》项目路演 PPT 文案与设计

本以文档旨在为《我的世界》网页版重构项目提供 8 分钟路演 PPT 的内容策划。包含每页的**画面生成提示词**（可用于 AI 生成配图或指导设计）、**PPT 核心文字**以及**演讲逐字稿**。

---

## 核心理念 (Core Philosophy)

> **“只有属于你的游戏，才是属于你的游戏。”**
>
> 我们拒绝快餐化、拒绝数值贬值。我们致力于打造一个有着“沉淀感”的世界——无论你离开多久，它都会在那里等你，永远属于你。

---

## PPT 页面规划 (Total: 10 Slides)

### 第 1 页：封面

*   **页面主题**：项目标题与Slogan
*   **PPT画面内容**：
    *   主标题：**Qoder MyWorld / 永恒世界**
    *   副标题：一个真正属于你的探索与建造空间
    *   背景图：夕阳下的樱花林生物群系，远处有一座巨型熊猫雕像，光影温暖。
*   **AI生成提示词 (Visual Prompt)**：
    > A beautiful, voxel-style sandbox game screenshot. A lush pink cherry blossom forest at sunset, warm orange light casting long shadows. In the distance, a large voxel statue of a panda using simple blocks. High quality, dreamy atmosphere, 3d render.
*   **演讲稿**：
    > 大家好，我是[你的名字]。今天我要为大家展示的作品是《Qoder MyWorld》。这不仅仅是一个基于 Web 的沙盒游戏，更是一次关于“游戏归属权”的探索，一个只属于玩家自己的永恒栖息地。

---

### 第 2 页：初心与痛点

*   **页面主题**：为什么做这个游戏？（拒绝快餐）
*   **PPT画面内容**：
    *   左侧：灰暗的、破碎的装备图标，写着“数值贬值”、“氪金迭代”。
    *   右侧：温暖的像素农场或小屋，写着“沉淀”、“等待”。
    *   核心金句：**“所有的东西都走得太快了。”**
*   **AI生成提示词 (Visual Prompt)**：
    > Split screen comparison. Left side: dark, glitchy abstract digital interface representing microtransactions and broken game items, cold colors. Right side: A warm, cozy voxel cottage interior with a fireplace, pixel art style, inviting and peaceful.
*   **演讲稿**：
    > 我做这个游戏的初衷，源于一种深深的疲惫。现在的游戏走得太快了。你辛苦打出来的装备，过三个月就被版本迭代变成了废品；免费游戏的背后，是一群以创收为目的的团队在算计你的时间。一旦服务器关闭，你的投入就化为泡影。我不想玩那种我知道将来我会放弃的游戏，我想要一种有“沉淀感”的游戏。

---

### 第 3 页：核心愿景

*   **页面主题**：沉淀感 (Sedimentation)
*   **PPT画面内容**：
    *   文字：**像星露谷物语，像我的世界**
    *   文字：**它一直在这里等你 (It waits for you)**
    *   背景：一个静谧的夜晚，篝火在旷野中燃烧，照亮了孤独但自由的玩家。
*   **AI生成提示词 (Visual Prompt)**：
    > Night time in a voxel world. A large bonfire burning brightly in the center, casting dynamic orange light on the surrounding grass blocks. A solitary square-headed character sitting by the fire, looking at the stars. Loneliness but freedom.
*   **演讲稿**：
    > 我向往像《星露谷物语》或《我的世界》那样的体验。你可以玩一辈子，自己在慢慢创造。你可以玩一段时间，厌倦了就去生活，当你回来时，你的庄园、你的牛羊、你搭建的一砖一瓦，依然会在那里平静地等你。不管你多老，它都在。只有属于你的游戏，才是真正属于你的游戏。这就是本项目最核心的灵魂。

---

### 第 4 页：技术基石 (Web & Performance)

*   **页面主题**：Web端的高性能重构
*   **PPT画面内容**：
    *   关键技术栈：**Three.js + Vanilla JavaScript**
    *   核心亮点：**InstancedMesh (实例化渲染)**
    *   数据：**10,000+ 方块 @ 60 FPS**
    *   背景：线框渲染图与实机渲染图的渐变过渡。
*   **AI生成提示词 (Visual Prompt)**：
    > Technical visualization. A voxel terrain transitions from wireframe mesh to fully textured colorful blocks. Text overlays: "Three.js", "WebGL", "60 FPS". Clean, tech-focused style.
*   **演讲稿**：
    > 为了让这个世界触手可及，我选择了 Web 平台。但 Web 渲染成千上万个方块是个巨大的挑战。在项目中，我没有依赖笨重的引擎，而是利用 **Three.js** 和 **InstancedMesh（实例化网格）** 技术进行了底层重构。
    > 我们将数万个方块的渲染请求合并为极少数的 Draw Call。这使得即使在大地图上，也能保持丝滑的 60 帧流畅度，实现了“秒开秒玩”的极致体验。

---

### 第 5 页：多彩世界 (Biomes)

*   **页面主题**：丰富的生物群系
*   **PPT画面内容**：
    *   四格拼图展示：
        1.  **森林 (Forest)**：绿树成荫
        2.  **沙漠 (Desert)**：金黄起伏
        3.  **海滩 (Beach)**：椰树与水
        4.  **樱花 (Sakura)**：粉色浪漫
*   **AI生成提示词 (Visual Prompt)**：
    > Four distinct video game biome landscapes arranged in a grid. Top-left: Green forest with oak trees. Top-right: Golden desert with cacti. Bottom-left: Sandy beach with palm trees and blue water. Bottom-right: Pink cherry blossom forest with falling petals. All in voxel style.
*   **演讲稿**：
    > 沉淀感来自于世界的丰富性。我们构建了多样化的生物群系生成算法。从郁郁葱葱的森林，到荒凉壮阔的沙漠；从惬意的海滩，到唯美的樱花林。利用**噪声算法 (Perlin Noise)** 生成起伏的地形，让每一次的探索都充满了新鲜感。

---

### 第 6 页：特色景观 (Giant Structures)

*   **页面主题**：巨物与奇观的浪漫
*   **PPT画面内容**：
    *   展示游戏中的巨型雕像：大象、老虎、恐龙。
    *   展示夜晚的巨型篝火。
    *   文字：**程序化生成的艺术**
*   **AI生成提示词 (Visual Prompt)**：
    > A giant voxel statue of an elephant made of grey blocks standing in a forest. Next to it, a massive tiger statue made of orange and black blocks. Dramatic camera angle looking up at these structures.
*   **演讲稿**：
    > 在这个世界里，我们通过代码放置了许多“奇观”。比如散落在世界各地的巨型动物雕像——森林里的大象和老虎，海滩边的恐龙。还有夜晚巨大的篝火，它们不仅仅是装饰，更是文明的图腾，给玩家一种“在这个荒野中并不孤单”的陪伴感。

---

### 第 7 页：细腻的交互 (Interaction & Physics)

*   **页面主题**：真实物理与丝滑手感
*   **PPT画面内容**：
    *   演示图/动图：玩家跳跃、方块破坏粒子效果、放置方块。
    *   技术点：**自定义 AABB 碰撞检测**、**防穿透物理修正**。
*   **AI生成提示词 (Visual Prompt)**：
    > Action shot. A voxel character jumping between floating islands. Particle effects exploiting from a broken block nearby. Dynamic motion blur.
*   **演讲稿**：
    > 沉淀感还需要扎实的手感来支撑。我们手写了物理引擎，实现了精确的 **AABB 碰撞检测**。我们特别解决了 Web 游戏中常见的穿模和卡顿问题，增加了地面吸附和防穿透逻辑，让玩家在方块间的每一次跳跃、每一次行走都扎实、可靠。你在这里留下的每一个脚印，都是真实的。

---

### 第 8 页：光影与氛围 (Atmosphere)

*   **页面主题**：日夜更替与沉浸感
*   **PPT画面内容**：
    *   展示从清晨到夜晚的天空盒变化。
    *   展示夜晚篝火的点光源效果，照亮四周的方块。
*   **AI生成提示词 (Visual Prompt)**：
    > A time-lapse collage of the same voxel landscape. Left strip is sunrise, middle is noon, right strip is night with stars and torch light illuminating the immediate area.
*   **演讲稿**：
    > 我们实现了完整的**日夜更替系统**。当夜幕降临，世界不会陷入死寂，我们放置的巨型篝火会散发出真实的点光源（Point Light），照亮周围的每一寸方块。这种光影的变化，赋予了建筑生命，让你辛苦搭建的小屋在夜晚显得格外温馨。

---

### 第 9 页：未来展望 (Roadmap)

*   **页面主题**：让世界更广阔
*   **PPT画面内容**：
    *   路线图样式：
        *   阶段一（已完成）：无限地形、物理系统、基础建造。
        *   阶段二（进行中）：多人联机、云端存档同步。
        *   阶段三（愿景）：完全去中心化的永恒世界。
*   **AI生成提示词 (Visual Prompt)**：
    > A roadmap graphic with 3d isometric icons. Step 1 shows a single player building. Step 2 shows two players shaking hands. Step 3 shows a globe interconnected with lines.
*   **演讲稿**：
    > 目前我们已经完成了高性能的核心引擎和地形生成。接下来，我们将引入多人联机功能，让“我的世界”变成“我们的世界”。但我们承诺，无论如何更新，存档的所有权永远属于玩家自己，我们可以提供云同步，但绝不绑架用户的数据。

---

### 第 10 页：结语

*   **页面主题**：再次点题
*   **PPT画面内容**：
    *   留白较多的大气背景。
    *   中心文字：**Qoder MyWorld**
    *   底部小字：**在这里，世界为你驻足。**
*   **AI生成提示词 (Visual Prompt)**：
    > Minimalist design. A single block of grass floating in a vast, beautiful blue sky with fluffy white clouds. Text in the center: "Thank You".
*   **演讲稿**：
    > 最后，我想再次引用那句话：那些免费的、数值膨胀的快餐游戏，最终只会让你投入的时间精力化成泡影。
    > 而在 Qoder MyWorld，这个世界会为你驻足。你去见见你的牛、你的猪、你的鸡，它们会一直等你。
    > 感谢大家，希望你们都能拥有一个属于自己的永恒世界。谢谢！

---
