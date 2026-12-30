# Financial Manager — Notas do projeto

## Verificação

- Backend: `mvn test` dentro de `financial-manager-backend` (suíte usa H2, flyway desligado em `src/test/resources/application.properties`).
- Frontend: `yarn test` (vitest) e `yarn build` dentro de `financial-manager-frontend`.
- Commit de cada feature/fix individualmente; evitar apóstrofos em heredocs de commit (já quebrou com `'` no texto).

## Referência de design — header futuro (aprovado pelo usuário em 2026-12-17)

Usuário gostou do estilo do header do painel "Portal do cliente" (screenshot de referência que ele enviou):

- Barra superior com breadcrumb/menu à esquerda (navegação por contexto) e **avatar/menu do usuário à direita**, que leva ao perfil dele.
- Abaixo da barra, uma área de título da página: kicker pequeno em maiúsculas (ex: "ÁREA DO CLIENTE"), título grande (ex: "Consumo e franquia"), subtítulo em cinza descrevendo a página, e ações contextuais à direita (seletor de período, botão exportar).
- Aplicar quando for redesenhar o header: saudação longa atual sai, título da página vira essa seção descritiva, e o usuário/logout/theme vão pra direita com avatar.
