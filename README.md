# Nexo (nome PROVISÓRIO) · prévia LRGZ

Landing de plataforma com contas/login, API e banco de dados. Prévia: https://azeugral.github.io/nexo-plataforma/ (noindex).

## CONFIRMAR com o cliente
- Nome e logo da plataforma (tudo usa "nexo"; trocar no index.html, favicon e código de exemplo).
- Cores exatas do sistema (aqui: fundo #07111E, azul-ciano #1F93C4, ciano claro #6FD3EC).
- Quais módulos existem de verdade: Contas, API e Banco são do pedido; Arquivos, Painel e Webhooks são exemplos.
- Itens de segurança (hash, 2 etapas, backup diário, logs, permissão por chave).
- URL da API, nome do SDK (@nexo/sdk) e links de Entrar / Criar conta / Documentação.
- Planos e preços (seção não incluída).

## Simulação (v2, 06/12)
- index.html: criar conta (validação, força da senha, termos) → código de 6 dígitos num e-mail simulado → painel. Entrar com senha (bloqueio após 5 erros), duas etapas, recuperar senha, conta de demonstração (demo@nexo.app / demo1234).
- app.html: visão geral com números e gráficos clicáveis, contas (busca, filtro, criar, bloquear, excluir), API (chaves com permissões + console que responde 200/201/401/403/404/409/422), banco (SELECT de leitura), arquivos (envio real local), webhooks (eventos, teste, entregas), configurações.
- Tudo em localStorage: nada sai do navegador. Ao ligar no sistema real, trocar NXConta e o app.js pelas chamadas da API dele.
