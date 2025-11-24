# Usando Granite Code com GGUF (Modelos Locais)

Este guia explica como configurar e usar modelos **Granite Code** em formato
GGUF para execução local, sem necessidade de APIs externas.

## O que é Granite Code GGUF?

Granite Code são modelos de linguagem especializados em código, desenvolvidos
pela IBM. O formato GGUF permite executar esses modelos localmente em sua
máquina usando quantização, reduzindo requisitos de memória.

## Pré-requisitos

1. **Node.js 20+** instalado
2. **Modelo GGUF** baixado (Granite Code em formato .gguf)
3. **Memória RAM suficiente**:
   - granite-code-3b: ~4GB RAM
   - granite-code-8b: ~8GB RAM
   - granite-code-20b: ~16GB RAM
   - granite-code-34b: ~24GB RAM

## Baixando Modelos Granite Code GGUF

Você pode baixar modelos Granite Code quantizados no formato GGUF de:

- [HuggingFace - IBM Granite](https://huggingface.co/models?search=granite-code+gguf)
- Procure por versões quantizadas (Q4_K_M, Q5_K_M, Q8_0, etc.)

Exemplo de download:

```bash
# Usando HuggingFace CLI
huggingface-cli download \
  ibm-granite/granite-code-8b-Q4_K_M-GGUF \
  granite-code-8b-Q4_K_M.gguf \
  --local-dir ./models
```

## Configuração

### Opção 1: Variáveis de Ambiente

```bash
# Definir o tipo de autenticação para GGUF local
export GEMINI_AUTH_TYPE=local-gguf

# Caminho para o arquivo do modelo GGUF (OBRIGATÓRIO)
export GGUF_MODEL_PATH="/path/to/granite-code-8b-Q4_K_M.gguf"

# Tamanho do contexto (opcional, padrão: 8192)
export GGUF_CONTEXT_SIZE=8192

# Número de camadas para GPU (opcional, padrão: 0 = somente CPU)
# Valores mais altos = mais uso de GPU, inferência mais rápida
export GGUF_GPU_LAYERS=0

# Iniciar o Gemini CLI
gemini
```

### Opção 2: Arquivo de Configuração

Edite `~/.gemini/settings.json`:

```json
{
  "model": {
    "name": "granite-code-8b",
    "ggufModelPath": "/path/to/granite-code-8b-Q4_K_M.gguf",
    "ggufContextSize": 8192,
    "ggufGpuLayers": 0
  }
}
```

Depois inicie com:

```bash
export GEMINI_AUTH_TYPE=local-gguf
gemini
```

## Usando Diferentes Modelos Granite

O Gemini CLI suporta vários tamanhos de modelos Granite Code:

```bash
# Granite Code 3B (mais leve, mais rápido)
gemini -m granite-code-3b

# Granite Code 8B (balanceado, recomendado)
gemini -m granite-code-8b

# Granite Code 20B (melhor qualidade)
gemini -m granite-code-20b

# Granite Code 34B (máxima qualidade, requer muito RAM)
gemini -m granite-code-34b
```

Ou usando aliases curtos:

```bash
gemini -m granite-3b
gemini -m granite-8b
gemini -m granite-20b
gemini -m granite-34b
```

## Aceleração GPU

Para usar GPU com GGUF, configure o número de camadas:

```bash
# CPU only (padrão)
export GGUF_GPU_LAYERS=0

# GPU parcial (exemplo: 20 camadas)
export GGUF_GPU_LAYERS=20

# GPU máxima (todas as camadas)
export GGUF_GPU_LAYERS=99
```

**Nota**: Suporte a GPU requer drivers CUDA (NVIDIA) ou Metal (Mac M1/M2/M3)
configurados.

## Exemplos de Uso

### Análise de Código

```bash
export GEMINI_AUTH_TYPE=local-gguf
export GGUF_MODEL_PATH="./models/granite-code-8b-Q4_K_M.gguf"

gemini -m granite-code-8b
> Analise este arquivo e encontre bugs potenciais
```

### Geração de Código

```bash
gemini -m granite-code-8b -p "Write a Python function to sort a list using quicksort"
```

### Modo Não-Interativo (Scripts)

```bash
gemini -m granite-code-8b \
  -p "Explain what this codebase does" \
  --output-format json
```

## Configurações Avançadas

### Ajustar Parâmetros de Geração

No arquivo `~/.gemini/settings.json`:

```json
{
  "modelConfigs": {
    "customAliases": {
      "my-granite": {
        "extends": "granite-code-base",
        "modelConfig": {
          "model": "granite-code-8b",
          "generateContentConfig": {
            "temperature": 0.3,
            "topP": 0.9,
            "topK": 30,
            "maxOutputTokens": 8192
          }
        }
      }
    }
  }
}
```

Depois use:

```bash
gemini -m my-granite
```

## Limitações

1. **Embeddings não suportados**: Modelos GGUF via node-llama-cpp não suportam
   geração de embeddings
2. **Ferramentas limitadas**: Alguns recursos podem não funcionar como com
   modelos Gemini
3. **Performance**: Inferência local é mais lenta que APIs cloud, especialmente
   em CPU
4. **Multimodal**: Modelos GGUF atuais não suportam imagens/vídeo

## Troubleshooting

### Erro: "GGUF model file not found"

- Verifique se o caminho em `GGUF_MODEL_PATH` está correto
- Use caminho absoluto ao invés de relativo

### Erro: "Out of memory"

- Use modelo menor (3B ou 8B)
- Use versão mais quantizada (Q4 ao invés de Q8)
- Reduza `GGUF_CONTEXT_SIZE`

### Inferência muito lenta

- Aumente `GGUF_GPU_LAYERS` se tiver GPU
- Use modelo menor
- Use versão mais quantizada (Q4_K_M)

### Erro: "Failed to load GGUF model"

- Verifique se o arquivo .gguf não está corrompido
- Reinstale dependências: `npm install`
- Verifique compatibilidade do formato GGUF

## Performance Esperada

Tempos aproximados de inferência (CPU Intel i7, 32GB RAM):

| Modelo      | Quantização | Tokens/s | Uso RAM |
| ----------- | ----------- | -------- | ------- |
| granite-3b  | Q4_K_M      | ~15 t/s  | 3-4GB   |
| granite-8b  | Q4_K_M      | ~8 t/s   | 6-8GB   |
| granite-8b  | Q8_0        | ~5 t/s   | 10-12GB |
| granite-20b | Q4_K_M      | ~3 t/s   | 14-16GB |
| granite-34b | Q4_K_M      | ~1.5 t/s | 22-24GB |

Com GPU (NVIDIA RTX 3090):

- granite-8b Q4_K_M: ~40-50 tokens/s

## Recursos Adicionais

- [Granite Code no HuggingFace](https://huggingface.co/ibm-granite)
- [node-llama-cpp Documentation](https://github.com/withcatai/node-llama-cpp)
- [GGUF Format Specification](https://github.com/ggerganov/ggml/blob/master/docs/gguf.md)

## Contribuindo

Encontrou um bug ou tem sugestões? Abra uma issue em:
https://github.com/google-gemini/gemini-cli/issues
