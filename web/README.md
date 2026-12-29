# Apoia-se Exporter — RE4 Typewriter Edition

Aplicação **React + Vite** compilada em **um único arquivo HTML autossuficiente** (`dist/index.html`) usando `vite-plugin-singlefile`.

- **Não precisa de servidor** para o usuário final.
- Basta enviar o arquivo **`dist/index.html`** e a pessoa dá um duplo clique para abrir no navegador.

## Para o usuário final

1. Abra [`dist/index.html`](dist/index.html) no Chrome, Edge, Firefox ou Brave.
2. Importe o CSV do Apoia-se (ou clique em **Carregar demo**).
3. Ajuste as categorias na aba **Categorias** (faixas ou valores exatos como `7`, `18`, `60+`).
4. Consulte o **Dashboard**, audite duplicidades em **Buscar** e baixe `.yaml`, `.json` ou `.csv`.

## Desenvolvimento e novo build

```bash
npm install
npm run dev     # desenvolvimento local
npm run build   # gera o dist/index.html único (~235 KB)
```
