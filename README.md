# LineRider-Symphony

《人生的旋转木马》双人音乐可视化。两条轨道用短跳、交替落地与回环表现圆舞曲的节拍和声部交接。

![双人轨道预览](assets/preview.gif)

## 从第一拍开始

打开[双人轨道](examples/merry-go-round-of-life/track.json)可查看轨道几何。成片每秒 40 帧，从物理第 8 帧开始。金色骑手在 0.65 秒离轨，1.00 秒随首音落地，对应物理第 48 帧。尾声调整了播放速度，具体换算见 [timeline.cjs](src/timeline.cjs)。

![两名骑手的腾空区间](assets/flights.svg)

每行 28 秒。金色和青色分别表示两位骑手，横条标记持续至少 5 帧的腾空。上下对齐表示同时腾空。

## 本地验证

安装 Node.js 18 或更高版本后，在仓库根目录运行

```sh
node tests/check.cjs
node src/overview.cjs > overview.svg
```

测试检查 11,984 条线的几何与编号、548 段腾空记录和剪辑时间换算。物理复核脚本 audit.cjs 和尾声搜索脚本 coda-search.cjs 另需外部物理引擎适配器。仓库未包含该适配器、原曲音频、乐谱或完整成片。
