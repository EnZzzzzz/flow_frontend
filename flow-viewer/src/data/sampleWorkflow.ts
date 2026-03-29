/**
 * 示例工作流数据
 * 一个简化的 ComfyUI Workflow JSON 0.4 示例
 */
import type { Workflow04, WorkflowRecord } from '../domain/comfy';

export const sampleWorkflow: Workflow04 = {
  "last_node_id": 9,
  "last_link_id": 12,
  "version": 0.4,
  "nodes": [
    {
      "id": 4,
      "type": "CheckpointLoaderSimple",
      "pos": [100, 200],
      "size": [320, 90],
      "flags": {},
      "order": 0,
      "mode": 0,
      "outputs": [
        {
          "name": "MODEL",
          "type": "MODEL",
          "links": [1],
          "slot_index": 0
        },
        {
          "name": "CLIP",
          "type": "CLIP",
          "links": [2, 3],
          "slot_index": 1
        },
        {
          "name": "VAE",
          "type": "VAE",
          "links": [4],
          "slot_index": 2
        }
      ],
      "widgets_values": ["sd_xl_base_1.0.safetensors"]
    },
    {
      "id": 5,
      "type": "EmptyLatentImage",
      "pos": [100, 400],
      "size": [320, 110],
      "flags": {},
      "order": 1,
      "mode": 0,
      "outputs": [
        {
          "name": "LATENT",
          "type": "LATENT",
          "links": [5],
          "slot_index": 0
        }
      ],
      "widgets_values": [1024, 1024, 1]
    },
    {
      "id": 6,
      "type": "CLIPTextEncode",
      "pos": [500, 100],
      "size": [400, 200],
      "flags": {},
      "order": 2,
      "mode": 0,
      "inputs": [
        {
          "name": "clip",
          "type": "CLIP",
          "link": 2,
          "slot_index": 0
        }
      ],
      "outputs": [
        {
          "name": "CONDITIONING",
          "type": "CONDITIONING",
          "links": [6],
          "slot_index": 0
        }
      ],
      "widgets_values": ["masterpiece, best quality, a beautiful landscape with mountains and lake at sunset, highly detailed"]
    },
    {
      "id": 7,
      "type": "CLIPTextEncode",
      "pos": [500, 350],
      "size": [400, 150],
      "flags": {},
      "order": 3,
      "mode": 0,
      "inputs": [
        {
          "name": "clip",
          "type": "CLIP",
          "link": 3,
          "slot_index": 0
        }
      ],
      "outputs": [
        {
          "name": "CONDITIONING",
          "type": "CONDITIONING",
          "links": [7],
          "slot_index": 0
        }
      ],
      "widgets_values": ["text, watermark, blurry, low quality, worst quality"]
    },
    {
      "id": 3,
      "type": "KSampler",
      "pos": [950, 200],
      "size": [320, 260],
      "flags": {},
      "order": 4,
      "mode": 0,
      "inputs": [
        {
          "name": "model",
          "type": "MODEL",
          "link": 1,
          "slot_index": 0
        },
        {
          "name": "positive",
          "type": "CONDITIONING",
          "link": 6,
          "slot_index": 1
        },
        {
          "name": "negative",
          "type": "CONDITIONING",
          "link": 7,
          "slot_index": 2
        },
        {
          "name": "latent_image",
          "type": "LATENT",
          "link": 5,
          "slot_index": 3
        }
      ],
      "outputs": [
        {
          "name": "LATENT",
          "type": "LATENT",
          "links": [8],
          "slot_index": 0
        }
      ],
      "widgets_values": [123456789, "randomize", 20, 8, "euler", "normal", 1]
    },
    {
      "id": 8,
      "type": "VAEDecode",
      "pos": [1350, 250],
      "size": [210, 60],
      "flags": {},
      "order": 5,
      "mode": 0,
      "inputs": [
        {
          "name": "samples",
          "type": "LATENT",
          "link": 8,
          "slot_index": 0
        },
        {
          "name": "vae",
          "type": "VAE",
          "link": 4,
          "slot_index": 1
        }
      ],
      "outputs": [
        {
          "name": "IMAGE",
          "type": "IMAGE",
          "links": [9],
          "slot_index": 0
        }
      ]
    },
    {
      "id": 9,
      "type": "SaveImage",
      "pos": [1650, 250],
      "size": [320, 270],
      "flags": {},
      "order": 6,
      "mode": 0,
      "inputs": [
        {
          "name": "images",
          "type": "IMAGE",
          "link": 9,
          "slot_index": 0
        }
      ],
      "widgets_values": ["ComfyUI"]
    }
  ],
  "links": [
    [1, 4, 0, 3, 0, "MODEL"],
    [2, 4, 1, 6, 0, "CLIP"],
    [3, 4, 1, 7, 0, "CLIP"],
    [4, 4, 2, 8, 1, "VAE"],
    [5, 5, 0, 3, 3, "LATENT"],
    [6, 6, 0, 3, 1, "CONDITIONING"],
    [7, 7, 0, 3, 2, "CONDITIONING"],
    [8, 3, 0, 8, 0, "LATENT"],
    [9, 8, 0, 9, 0, "IMAGE"]
  ],
  "groups": [],
  "config": {},
  "extra": {
    "ds": {
      "scale": 0.8,
      "offset": [50, 50]
    },
    "info": {
      "name": "SDXL 基础工作流示例",
      "description": "一个标准的 SDXL 文生图工作流，包含模型加载、提示词编码、采样器、VAE解码和图像保存"
    }
  }
};

export const sampleWorkflowRecord: WorkflowRecord = {
  id: "sample-1",
  name: "SDXL 基础工作流示例",
  description: "一个标准的 SDXL 文生图工作流，包含模型加载、提示词编码、采样器、VAE解码和图像保存",
  workflow: sampleWorkflow,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
