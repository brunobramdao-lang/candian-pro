# Candian Pro — sistema de orçamentos da Candian (ex-Candian Pro / ORCAN)

Sistema web de orçamentos para escritórios de engenharia, topografia e regularização, feito a partir da planilha ORCAN. Cada cliente tem login próprio, a marca do próprio negócio e os orçamentos salvos na conta.

## Planos

| Produto | O que libera |
|---|---|
| **Básico (R$ 47)**: compra na página de vendas | 95 serviços com faixas de preço, pacotes prontos, ajuste de preço da região, proposta em PDF e proposta online (link) com a marca do cliente, envio por WhatsApp e e-mail, aviso de quando o cliente abriu, cadastro de clientes, dicas de venda, até 15 orçamentos salvos, boleto parcelado e desconto à vista, instalação como app no celular |
| **Completo (+R$ 47)** | Custo, margem e lucro de cada orçamento, alerta de desconto que dá prejuízo, aceite online pelo cliente, situação de cada orçamento com motivo de perda, lembrete de retorno, painel de resultados, contrato automático, cobrança da entrada por Pix (QR Code e copia e cola) e recibo, taxas de cartório e prefeitura automáticas, calculadora do cartão, vários vendedores, orçamentos ilimitados |
| **Completo + Cardápio (R$ 67)** | Tudo acima e o Cardápio de Serviços |
| **Cardápio (R$ 19)** | Cardápio de Serviços: 95 serviços por área, com sumário e a marca do cliente, exportado em PDF |

## Como publicar

O sistema roda no Railway (app + banco PostgreSQL no mesmo projeto), publicado automaticamente a partir do GitHub. O passo a passo completo está no guia "Candian Pro: como colocar no ar". Variáveis (aba **Variables** do serviço no Railway; modelo em `.env.exemplo`):

| Variável | Para que serve | Exemplo |
|---|---|---|
| `JWT_SECRET` | Chave dos logins (texto longo e aleatório) | `k3j4h5g6...` |
| `ADMIN_EMAIL` | Seu e-mail. No "Primeiro acesso" com ele, nasce a conta de admin | `voce@email.com` |
| `APP_URL` | Endereço do sistema, sem barra no fim | `https://app.candianpro.com.br` |
| `KIWIFY_TOKEN` | Token do webhook criado na Kiwify | (copiado da Kiwify) |
| `KIWIFY_PRODUTOS` | ID de cada produto da Kiwify e o que ele libera | `abc123:base,def456:completo,ghi789:combo,jkl012:cardapio` |
| `CHECKOUT_COMPLETO` / `CHECKOUT_COMBO` / `CHECKOUT_CARDAPIO` | Links de checkout dos upgrades (aparecem dentro do app) | `https://pay.kiwify.com.br/...` |
| `PRECO_COMPLETO` / `PRECO_COMBO` / `PRECO_CARDAPIO` | Preços mostrados nos cards (padrão 47 / 67 / 19) | |
| `SUPORTE_WHATSAPP` | WhatsApp do suporte, com DDI e DDD | `5532999999999` |
| `RESEND_API_KEY` e `EMAIL_FROM` | Opcional: e-mail automático com o link de acesso | `Candian Pro <acesso@candianpro.com.br>` |
| `LIMITE_ORCAMENTOS_BASICO` | Orçamentos salvos no básico (padrão 15) | |
| `ACCESS_CODE` | Opcional e antigo: cadastro com código. Deixe vazio para o acesso vir só pela compra | |
| `WEBHOOK_SECRET` | Opcional: webhook genérico (Zapier/Make) em `/api/webhook/pagamento` | |

Sem `KIWIFY_PRODUTOS`, o sistema reconhece o produto pelo nome: "cardápio" libera o cardápio, "completo" ou "upgrade" libera o completo, "combo" ou "tudo" libera os dois, qualquer outro nome libera o básico.

## Como o cliente recebe o acesso (Kiwify)

1. O cliente compra na Kiwify. A Kiwify avisa o sistema pelo webhook (`/api/webhook/kiwify`, assinatura conferida com o `KIWIFY_TOKEN`).
2. O sistema cria a conta com o e-mail e o celular da compra, no plano comprado, ainda sem senha.
3. O cliente abre o sistema, toca em **Primeiro acesso**, digita o e-mail da compra e confirma os 4 últimos dígitos do celular informado na compra. Aí cria a senha e entra. Com o `RESEND_API_KEY` ligado, ele recebe o link de criar senha por e-mail na hora da compra, e o "Esqueci minha senha" também passa a funcionar.
4. **Upgrade:** dentro do app, os botões levam aos checkouts de upgrade. Comprando com o mesmo e-mail, as funções aparecem sozinhas (o app confere ao voltar para a aba).
5. **Reembolso ou chargeback:** do básico suspende o acesso; do completo volta para o básico; do cardápio tira o cardápio. Uma compra nova reativa a conta.
6. **Admin:** mostra a URL do webhook, o que está configurado, os últimos avisos da Kiwify, e libera acesso na mão (com link de criar senha para mandar pelo WhatsApp).

## Tutoriais

1. Coloque os vídeos (MP4) em `public/tutoriais/`.
2. Liste os vídeos em `data/tutoriais.json`:

```json
[
  { "titulo": "Como criar seu primeiro orçamento", "descricao": "3 min", "url": "/tutoriais/01-orcamento.mp4" }
]
```

Links do YouTube no formato embed (`https://www.youtube.com/embed/ID`) também funcionam.

## Dados padrão

O arquivo `data/catalogo.json` traz os 95 serviços, as 458 faixas de preço, os custos operacionais, as tabelas de emolumentos (Registro de Imóveis e Cartório de Notas), as taxas de prefeitura e as taxas de cartão da planilha original.

- Os nomes de clientes e os telefones da planilha **não** foram copiados.
- Cada cliente pode editar os próprios preços, e a versão completa também custos e taxas, sem afetar os outros clientes.
- **Emolumentos e taxas de prefeitura são valores de Minas Gerais.** Clientes de outros estados devem ajustar as tabelas em "Custos e taxas".
- **Descrições corrigidas:** 11 (Petição - Usucapião), 29 (Laudo - PRAD), 70 (Petição - Inventário) e 71 (Petição - Divisão) tinham texto trocado ou incompleto na planilha. O Rafael deve revisar.

## Novidades da versão 2

- **Proposta online:** cada orçamento enviado ganha um link `https://SEU-DOMINIO/p/<código>`. O cliente abre sem login, vê a proposta com a marca da empresa e baixa o PDF. Cada abertura é registrada (o botão "Ver como o cliente" não conta como visualização).
- **Envio:** WhatsApp (link `wa.me` com a mensagem pronta), e-mail (abre o aplicativo de e-mail do usuário já preenchido) e copiar link. Não depende de nenhum serviço pago. Envio automático por e-mail, sem abrir o app de e-mail, exigiria um serviço como Resend ou SendGrid (não incluído).
- **Aceite online (completo):** o cliente aceita pelo link, com nome e confirmação. O sistema grava data, hora e IP e marca o orçamento como fechado. Se a empresa cadastrou a chave Pix, a página mostra o Pix da entrada logo após o aceite.
- **Pix:** gerado no próprio sistema, no padrão BR Code do Banco Central (copia e cola e QR Code). Não confirma o pagamento sozinho: o usuário confere no banco.
- **Questionário de boas-vindas:** aparece no primeiro acesso, com autorização de contato (LGPD). Em **Admin**, o botão **Baixar base (CSV)** exporta todos os cadastros com as respostas e se autorizaram contato.
- **Pacotes:** ficam em `data/catalogo.json`, na chave `pacotes` (nome, descrição e códigos dos serviços).
- **Instalar como app:** `manifest.webmanifest`, `sw.js` e ícones em `public/marca/`. Funciona com o site publicado em HTTPS.
- **Banco de dados:** a tabela `orcamentos` ganhou as colunas `token` e `acomp`. O sistema cria as duas sozinho ao iniciar, inclusive em bancos que já existiam.
- **Contrato:** modelo de referência preenchido com os dados do orçamento. Deve ser revisado por um advogado antes do uso.

## Novidades da versão 3 (Candian Pro)

- **Identidade da Candian:** verde escuro, verde limão e branco perolado, com degradês e brilho. Títulos em Montserrat, texto em Manrope. Logo e ícones novos em `public/marca/` (cores aproximadas das fotos: troque pelos arquivos oficiais da Candian quando tiver).
- **Proposta em formato de apresentação:** capa, quem somos (texto, números de destaque e até 3 fotos), o caso do cliente, linha do tempo das etapas, investimento, formas de pagamento, o que não está incluso, por que nos escolher e próximos passos. Vale para o link do cliente e para o PDF.
- **3 modelos de proposta:** Moderno, Clássico e Executivo, escolhidos em **Minha empresa › Sua proposta**, com o botão "Ver como fica". A proposta usa a cor e o logo de cada usuário, não a da Candian.
- **Campo "O caso do cliente"** no orçamento, que aparece na proposta.

## Novidades da versão 4

- **Kiwify integrada:** compra, upgrade, reembolso e chargeback liberam ou tiram funções sozinhos. Tela de admin com a ligação, os avisos recebidos e o link de acesso para mandar ao cliente.
- **Primeiro acesso:** o cliente cria a própria senha com o e-mail da compra e os 4 últimos dígitos do celular. Senha esquecida: link pelo e-mail (com Resend) ou pelo suporte.
- **Cardápio com passo a passo:** cada um dos 95 serviços tem as etapas para o cliente (campo `etapas` em `data/catalogo.json`, gerado por `tools/etapas.py`). Dá para editar em Serviços e preços › Editar. Busca por serviço e opção de passo a passo no PDF.
- **Logo nova:** a marca do Candian Pro agora usa o "C" duplo da Candian (anel verde escuro com aba e C limão com cauda). Arquivos em `public/marca/`.
- **Correções:** ícone gigante em Tutoriais, valores cortados nos cartões do celular, tabela de serviços no celular, janelas que ficavam abertas ao trocar de tela, admin que não conseguia criar conta, recarga do plano depois do upgrade.
