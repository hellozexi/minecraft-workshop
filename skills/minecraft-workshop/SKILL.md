---
name: minecraft-workshop
description: Design buildable Minecraft Java 1.21.1 voxel structures and redstone devices for 方块工坊. Use for architectural layout, signal paths, computational redstone, input/output behavior, or correcting a workshop blueprint.
---

# 方块工坊

先找出玩家能实际检验的目标。记录尺寸指的是主体还是含底座的总范围、玩家从哪一侧接近、哪里操作、如何看出成功。示例算式只是一个测试，必须允许改变输入。遇到修复请求，对照失败坐标或反例追到第一个错误模块，再复查所有出口。

- 建筑与外观使用 [建筑设计](references/building.md)。
- 红石、计算器与 CPU 使用 [红石工程](references/redstone.md)。有外壳的装置先让裸电路通过，再在留空区外加建筑。
- 工坊会注入本次可用的绘图语法、材料和返回格式，严格遵守。没有运行环境时交付带坐标、朝向、材料与验收步骤的设计，清楚标注哪些只是推演。

以最终放置结果验收。后写入的方块会覆盖先前放置的内容。检查每个重复阵列的最后一项，末坐标等于起点加 (次数 − 1) × 步长。逐层检查极值、通道和形状，区别外观草图、已通过逻辑测试的设计和游戏实测结果。
