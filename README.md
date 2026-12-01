# Fabrika — versão limpa para apresentação

Protótipo frontend em React, TypeScript e Vite, baseado no projeto original. A instalação começa sem produtos, materiais, taxas ou indicadores fictícios; os dados inseridos ficam somente no navegador utilizado.

## Como rodar

Use Node.js compatível com Vite 7 (20.19+ ou 22.12+). Na pasta que contém `package.json`:

```bash
npm install
npm run dev
```

Abra o endereço indicado no terminal, normalmente `http://localhost:5173`. Na tela de login, use o botão **Entrar como Administrador**. O login é simulado e não protege dados reais.

## O que apresentar

- A ficha técnica abre sem produto nem materiais. Em cada categoria, clique em **Cadastrar tecido**, **Cadastrar aviamento** ou **Cadastrar beneficiamento**, informe nome, código, unidade e preço e clique em **Salvar material**. Em seguida, clique em **Adicionar** na categoria para incluir o item na ficha e definir sua quantidade.
- O nome do produto, código, parâmetros de custo e preço podem ser preenchidos na própria ficha. Os cálculos são demonstrativos e precisam de validação das regras do negócio.
- Os cadastros do menu permitem registros simplificados; eles ainda não estão conectados automaticamente aos materiais da ficha. Cadastre os materiais diretamente na ficha para demonstrá-los.
- Produtos aprovados e registros simplificados ficam guardados localmente neste navegador. A versão usa uma chave própria e não apaga os dados de versões anteriores.
- Indicadores, produção, relatórios, integrações e sustentabilidade aparecem como áreas sem dados ou em desenvolvimento, evitando apresentar exemplos como resultados reais.

## Limitações

Não há backend, banco compartilhado, integração com ERP, autenticação real, sincronização entre dispositivos ou segurança para dados empresariais. O login, as permissões e a aprovação servem apenas para explorar o fluxo. O cadastro de materiais da ficha é independente do menu de cadastros e do estoque; nesta versão ainda não há edição ou exclusão de materiais da ficha. O histórico de versões da ficha não está implementado. Outros módulos não são apresentados como completos.

Use dados fictícios claramente identificados durante a apresentação e não utilize dados sensíveis ou a operação real da empresa neste protótipo.
