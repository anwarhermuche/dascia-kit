// Copie para .railway/railway.ts. Melhor ainda: num projeto que já existe, rode `railway config pull`, que escreve este
// arquivo com o que está no ar, e só acrescente o que falta. Recurso que some daqui é apagado no próximo apply.
import { defineRailway, github, postgres, preserve, project, service } from "railway/iac";

export default defineRailway(() => {
  const banco = postgres("postgres");

  const web = service("web", {
    source: github("PREENCHER/PREENCHER", { branch: "main" }),
    // Roda entre o build e a troca de versão. Se falhar, a versão velha continua no ar.
    preDeploy: "node dist/migrar.js",
    healthcheck: "/saude",
    healthcheckTimeout: 120,
    env: {
      DATABASE_URL: banco.env.DATABASE_URL,
      // Segredo nunca é escrito aqui: preserve() mantém o valor que está no Railway.
      SESSAO_SEGREDO: preserve(),
    },
  });

  return project("PREENCHER", { resources: [banco, web] });
});
