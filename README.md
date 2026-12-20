# LineRider Symphony

[English](README.en.md) · [双人轨道](examples/merry-go-round-of-life/track.json) · [AI 制作教程](docs/tutorial.md) · [Codex Skill](docs/skill.md)

我用 [Line Rider](https://www.linerider.com/) 把久石让的《人生的旋转木马》画成了两条可以滑行的轨道。

[下载完整视频（4:37）](https://github.com/Richard-717/LineRider-Symphony/releases/download/film-v1.0/Merry-Go-Round-of-Life.mp4) · [有声片段（12 秒）](assets/coda.mp4)

![《人生的旋转木马》00:59，两人交替落地](assets/duet.webp)

这是我西方音乐鉴赏课的作业，用的是《哈尔的移动城堡》主题曲的钢琴独奏版。我最初的想法是让一个小人跟着旋律滑，另一个跟着伴奏滑。

我对着谱子听，定好起跳和落地的时间，再让 AI 写程序画轨道。开头改了好几版，最后只留了个短跳，让小人在钢琴响起时刚好落地。

## 圆舞曲主题的再现

第一次听到圆舞曲主题时，右手在一个降 B 上停了三拍。到了 **03:46**，熟悉的旋律又回来了。同样的三拍里，这次一连弹了六个音，一路往下走。

我想把两句放在一起，试过让第三个小人沿着原来的轨道再滑一遍。画面有点挤，注意力也跟着跑了。后来我把第三个小人换成了一个绿色空心圆。

![第 159 小节，绿色空心圆沿着原句的轨迹前行，金色雪橇随六个音向下滑开，虚线连接两者](assets/guide/variation.png)

*第 10 小节和第 159 小节按拍子对齐。绿圈沿着原句往前走，雪橇跟着新旋律滑了下去。*

## 重画尾声里的 2.25 秒

有一版看完，我想留下最后的双回环，重画进环前那串琶音。听到 **04:27**，琴声先往上走，折回来一下，又一路冲得更高。旧版几乎看不出中间那一下回落。

我保留了青色的路线和两个环，让 AI 重算金色雪橇脚下的几段坡。两版试跑记录叠在一起，**四次触轨的时间一帧都没变**。从 E5 到 F4 那一小段，雪橇回落的幅度却有了原来的三倍多。

![同一段 2.25 秒内，金色雪橇在成片中的上升和回落都比旧稿明显，四次触轨时间相同](assets/guide/coda-traces.svg)

*金色雪橇的相对高度，每秒取 40 帧。虚线是旧稿，实线是成片，圆点是触轨时刻。*

[![尾声里两架雪橇随钢琴声起伏，同时绕到环顶，最后停在旗边](assets/coda-hd.webp)](assets/coda.mp4)

[听这 12 秒的钢琴声](assets/coda.mp4) · 最后一个和弦从低到高铺开，弹到最高音时，两架雪橇一起到了环顶。

## 制作笔记

我先让 GPT-6.2 Sol 和 GPT-6.3 Astra 帮我找了不少前人对这首曲子的分析和演奏解读，再对着乐谱和同版 MIDI 一句句听，挑出值得用动作表现的音。

AI 帮我写程序，让 Line Rider 的物理引擎试跑不同的轨道。改完一段坡，还得往后看几跳。有时这一拍落准了，出弯的速度也变了，下一拍反倒接不上。

两架雪橇在同一份[双人轨道](examples/merry-go-round-of-life/track.json)里跑完全曲。把它导入 Line Rider 就能单看动作。夜景、运镜和动态五线谱是后期根据模拟结果和乐谱另外渲染的。

- [用 Codex 编排自己的曲子](docs/skill.md) · 我把读谱、画轨和试跑的流程做成了一个 Skill。可以先看它做的[《归燕》](docs/swallows.mp4)。
- [跟着教程做第一跳](docs/tutorial.md) · 挪一挪接落线，让雪橇提前或推迟一帧落地。
- [渲染两秒样片](docs/preview.md) · 仓库附有前 80 帧的动作数据。改轨后重新模拟需要另备兼容的物理引擎。
- [查看全曲腾空时间图](assets/flights.svg) · 每行 28 秒，两种颜色重叠的时间里，两人都在空中。

钢琴谱和 MIDI 采用 [Ichigo’s Sheet Music](https://ichigos.com/sheets/h) 收录的 musescore_guyze 版本。轨道搜索参考了 [zz85 的 Bosh](https://github.com/zz85/midiviz/tree/gh-pages/bosh)。

## 许可证

本项目的原创代码（包括 `src/`、`tests/` 和 `skills/` 下的代码）采用 [MIT 许可证](LICENSE)。分发代码或其实质性部分时，请保留版权声明和许可声明。

音乐、录音、乐谱、完整影片、视频片段、动图及其他视觉素材、示例轨道与动作数据均不在本次 MIT 授权范围内。Line Rider 引擎及其他第三方内容的权利归各自权利人所有。使用这些内容前，请另行确认授权。
