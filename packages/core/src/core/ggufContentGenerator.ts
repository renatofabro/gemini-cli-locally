/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  CountTokensResponse,
  GenerateContentResponse,
  GenerateContentParameters,
  CountTokensParameters,
  EmbedContentResponse,
  EmbedContentParameters,
  Part,
  Content,
} from '@google/genai';
import type { ContentGenerator } from './contentGenerator.js';
import {
  getLlama,
  LlamaChatSession,
  type LlamaModel,
  type LlamaContext,
} from 'node-llama-cpp';
import { existsSync } from 'node:fs';

export type GGUFConfig = {
  modelPath: string;
  contextSize?: number;
  gpuLayers?: number;
};

/**
 * ContentGenerator implementation for local GGUF models using node-llama-cpp
 */
export class GGUFContentGenerator implements ContentGenerator {
  private modelPath: string;
  private contextSize: number;
  private gpuLayers: number;
  private model: LlamaModel | null = null;
  private context: LlamaContext | null = null;

  constructor(config: GGUFConfig) {
    this.modelPath = config.modelPath;
    this.contextSize = config.contextSize || 8192;
    this.gpuLayers = config.gpuLayers || 0;

    // Validate model path
    if (!existsSync(this.modelPath)) {
      throw new Error(`GGUF model file not found: ${this.modelPath}`);
    }
  }

  private async ensureModelLoaded(): Promise<void> {
    if (this.model) {
      return;
    }

    try {
      const llama = await getLlama();
      this.model = await llama.loadModel({
        modelPath: this.modelPath,
      });

      this.context = await this.model.createContext({
        contextSize: this.contextSize,
        gpuLayers: this.gpuLayers,
      });
    } catch (error) {
      throw new Error(
        `Failed to load GGUF model from ${this.modelPath}: ${error}`,
      );
    }
  }

  private convertPartsToText(parts: Part[]): string {
    return parts
      .map((part) => {
        if ('text' in part) {
          return part.text;
        } else if ('inlineData' in part) {
          return '[Image/Binary Data - Not supported in GGUF mode]';
        } else if ('fileData' in part) {
          return '[File Data - Not supported in GGUF mode]';
        } else if ('functionCall' in part) {
          return `[Function Call: ${part.functionCall.name}]`;
        } else if ('functionResponse' in part) {
          return `[Function Response: ${part.functionResponse.name}]`;
        }
        return '';
      })
      .join('\n');
  }

  private convertContentsToPrompt(contents: Content[]): string {
    return contents
      .map((content) => {
        const role = content.role === 'model' ? 'Assistant' : 'User';
        const text = this.convertPartsToText(content.parts);
        return `${role}: ${text}`;
      })
      .join('\n\n');
  }

  async generateContent(
    request: GenerateContentParameters,
    _userPromptId: string,
  ): Promise<GenerateContentResponse> {
    await this.ensureModelLoaded();

    const session = new LlamaChatSession({
      contextSequence: this.context.getSequence(),
    });

    // Convert contents to prompt
    const prompt = this.convertContentsToPrompt(request.contents);

    // Generate response
    const response = await session.prompt(prompt, {
      temperature: request.generationConfig?.temperature,
      topP: request.generationConfig?.topP,
      topK: request.generationConfig?.topK,
      maxTokens: request.generationConfig?.maxOutputTokens || 2048,
    });

    // Convert to Gemini response format
    return {
      candidates: [
        {
          content: {
            parts: [{ text: response }],
            role: 'model',
          },
          finishReason: 'STOP',
          index: 0,
        },
      ],
      usageMetadata: {
        promptTokenCount: 0, // node-llama-cpp doesn't provide this easily
        candidatesTokenCount: 0,
        totalTokenCount: 0,
      },
    };
  }

  async *generateContentStream(
    request: GenerateContentParameters,
    _userPromptId: string,
  ): AsyncGenerator<GenerateContentResponse> {
    await this.ensureModelLoaded();

    const session = new LlamaChatSession({
      contextSequence: this.context.getSequence(),
    });

    const prompt = this.convertContentsToPrompt(request.contents);

    let accumulatedText = '';

    // Stream tokens
    for await (const chunk of session.promptWithMeta(prompt, {
      temperature: request.generationConfig?.temperature,
      topP: request.generationConfig?.topP,
      topK: request.generationConfig?.topK,
      maxTokens: request.generationConfig?.maxOutputTokens || 2048,
    })) {
      if (typeof chunk === 'string') {
        accumulatedText += chunk;

        yield {
          candidates: [
            {
              content: {
                parts: [{ text: accumulatedText }],
                role: 'model',
              },
              finishReason: 'STOP',
              index: 0,
            },
          ],
          usageMetadata: {
            promptTokenCount: 0,
            candidatesTokenCount: 0,
            totalTokenCount: 0,
          },
        };
      }
    }
  }

  async countTokens(
    request: CountTokensParameters,
  ): Promise<CountTokensResponse> {
    await this.ensureModelLoaded();

    const prompt = this.convertContentsToPrompt(request.contents);

    // Estimate token count (GGUF doesn't have exact tokenization API easily accessible)
    // Rough approximation: ~4 characters per token for English text
    const estimatedTokens = Math.ceil(prompt.length / 4);

    return {
      totalTokens: estimatedTokens,
    };
  }

  async embedContent(
    _request: EmbedContentParameters,
  ): Promise<EmbedContentResponse> {
    // GGUF models typically don't support embeddings via node-llama-cpp
    // This would require a separate embedding model
    throw new Error(
      'Embedding is not supported for GGUF models in this implementation',
    );
  }
}
