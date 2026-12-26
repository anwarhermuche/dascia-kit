# Exemplo para Node. O que importa em qualquer linguagem: base em versão fixa (o Dependabot atualiza), instalação pelo
# arquivo de versões, etapa final sem as ferramentas de build, usuário sem poder de root e nenhum segredo no build.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM node:24-slim
# O npm não é usado em produção, e as dependências dele aparecem na varredura.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app ./
ARG VERSAO=local
ENV VERSAO=$VERSAO
USER node
EXPOSE 3000
# Direto no node, sem npm: assim o SIGTERM chega ao app e ele termina os pedidos antes de sair.
CMD ["node", "dist/servidor.js"]
