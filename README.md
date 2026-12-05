<div align="center">

# Robo3D-VLM: Grounding Embodied Reasoning in 3D for Robotic Manipulation

**Mingchao Qi, Zihao Liu, Yuanjin Li, Jie Li, Yuebo Meng, Xing Liu, Zhengxiong Liu, Panfeng Huang**

[![Project Page](https://img.shields.io/badge/Project-Page-0284c7?style=for-the-badge)](https://mingchaoqi.github.io/Robo3D-VLM/)
[![arXiv](https://img.shields.io/badge/arXiv-2611.38702-b31b1b?style=for-the-badge)](https://arxiv.org/abs/2611.38702)
[![Robo3D-Bench](https://img.shields.io/badge/HuggingFace-Robo3D--Bench-ff9d00?style=for-the-badge)](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench)

</div>

<p align="center">
  <img src="assets/overview.png" width="95%" alt="Overview of Robo3D-VLM" />
</p>

## Overview

**Robo3D-VLM** is a 7B 3D-aware vision-language model that grounds the full chain of embodied reasoning in metric 3D space — spanning **3D Spatial Understanding (3D-SU)**, **3D Referring Expression Grounding (3D-REG)**, **3D Object Functional Grounding (3D-OFG)**, **3D Region Referring Grounding (3D-RRG)**, and **3D Trace Generation (3D-TG)**.

- **Pixel-Aligned 3D Visual Encoding**: Injects 3D point-cloud embeddings directly into pixel-aligned visual tokens without adding extra tokens or inference overhead.
- **Two-Stage Training (SFT -> 3D-Rewarded GRPO)**: Learns metric 3D spatial understanding via SFT and generalizes across the full 3D embodied reasoning chain via GRPO with modular rewards computed directly in 3D.
- **Strong Zero-Shot Generalization**: Achieves **72.0%** on **Robo3D-P** (vs. 9.1% best baseline), **88.4% / 78.2%** on **SimplerEnv** WidowX / Google Robot, and **88.0%** across five real-world Franka manipulation tasks without robot-specific action training.

## Release Checklist

- [x] Paper on [arXiv](https://arxiv.org/abs/2611.38702)
- [x] Project Page: [https://mingchaoqi.github.io/Robo3D-VLM/](https://mingchaoqi.github.io/Robo3D-VLM/)
- [x] Benchmark on Hugging Face: [MingchaoQi/Robo3D_Bench](https://huggingface.co/datasets/MingchaoQi/Robo3D_Bench)
- [x] [Robo3D-Bench evaluation code and instructions](Evaluation/README.md)
- [ ] Training & Inference Code
- [ ] Model Checkpoints & Robo3D-3M Dataset

## Citation

```bibtex
@article{qi2026robo3dvlm,
  title   = {Robo3D-VLM: Grounding Embodied Reasoning in 3D for Robotic Manipulation},
  author  = {Qi, Mingchao and Liu, Zihao and Li, Yuanjin and Li, Jie and Meng, Yuebo and Liu, Xing and Liu, Zhengxiong and Huang, Panfeng},
  journal = {arXiv preprint arXiv:2611.38702},
  year    = {2026}
}
```
