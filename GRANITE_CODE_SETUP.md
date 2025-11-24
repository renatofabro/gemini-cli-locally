# Setup Rápido: Granite Code GGUF

Este fork do Gemini CLI adiciona suporte para modelos **Granite Code** em
formato GGUF, permitindo execução local sem APIs externas.

## Instalação Rápida

```bash
# 1. Clone e instale
git clone https://github.com/renatofabro/gemini-cli-locally
cd gemini-cli-locally
npm install

# 2. Baixe um modelo Granite Code GGUF
# Exemplo: https://huggingface.co/ibm-granite/granite-code-8b-Q4_K_M-GGUF
# Salve em: ./models/granite-code-8b-Q4_K_M.gguf

# 3. Configure e execute
export GEMINI_AUTH_TYPE=local-gguf
export GGUF_MODEL_PATH="./models/granite-code-8b-Q4_K_M.gguf"
npm run build
npm start
```

## Uso

```bash
# Usar Granite Code 8B
gemini -m granite-code-8b

# Ou alias curto
gemini -m granite-8b
```

## Modelos Suportados

- `granite-code-3b` - Leve, ~4GB RAM
- `granite-code-8b` - Recomendado, ~8GB RAM
- `granite-code-20b` - Alta qualidade, ~16GB RAM
- `granite-code-34b` - Máxima qualidade, ~24GB RAM

## Configurações Opcionais

```bash
# Tamanho do contexto (padrão: 8192)
export GGUF_CONTEXT_SIZE=8192

# GPU layers (0 = CPU only)
export GGUF_GPU_LAYERS=0
```

## Documentação Completa

Veja [docs/granite-code-gguf.md](docs/granite-code-gguf.md) para:

- Download de modelos
- Configuração avançada
- Troubleshooting
- Otimização de performance

## Diferenças do Gemini CLI Original

Este fork adiciona:

- ✅ Suporte a modelos GGUF locais
- ✅ AuthType `local-gguf`
- ✅ Configurações para Granite Code
- ✅ Execução offline sem APIs

## Contribuindo

Issues e PRs são bem-vindos!
