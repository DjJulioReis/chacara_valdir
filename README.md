# Chácara do Valdir

Site institucional responsivo e protótipo navegável para a Chácara do Valdir, com eventos da casa e de terceiros, páginas individuais de evento, serviços separados e galeria demonstrativa.

## Executar localmente

Abra `index.html` no navegador ou inicie um servidor estático na raiz do projeto:

```powershell
python -m http.server 8000
```

Depois, acesse `http://localhost:8000`.

O protótipo do painel administrativo está em `http://localhost:8000/admin-prototipo.html`. Os detalhes individuais dos eventos usam `evento.html?id=...`.

## Publicação da prévia

O workflow do GitHub Pages publica os arquivos estáticos ao receber alterações na branch `djjulioreis-site-chacara-valdir`. Ele envia somente os arquivos HTML, CSS, JavaScript e `assets/` ao site; não publica este README. O repositório precisa permanecer público para usar o Pages no plano atual. Isso também torna o código e o protótipo administrativo acessíveis publicamente; não insira dados privados. Administração, uploads e reservas continuam sem backend e não persistem.

## Limitações da demonstração

- Os quatro cartazes antigos, de novembro e dezembro de 2026, estão no arquivo histórico. O Baile do Hawaii Flashback usa o cartaz enviado; o ano de 2027 para 27 de fevereiro é uma inferência provisória a confirmar com a organização. Três cartões futuros adicionais são exemplos fictícios e aparecem identificados como `DEMONSTRAÇÃO`; seus preços não são ofertas.
- O cadastro de eventos permite editar nome, organização, miniatura, descrição, data e sua observação, contato específico, programação, valores, refeições, mesas e estado de publicação. Eventos `DEMONSTRAÇÃO` também podem ser removidos da prévia. As alterações são locais, descartadas ao sair e não alteram as fichas públicas.
- Cada evento tem configuração de entrada gratuita ou paga e categorias de mesas com capacidade, quantidade e valor opcional. Eventos pagos mostram um mapa responsivo com 84 posições demonstrativas (cerca de 20% menos que a planta de referência); eventos gratuitos não mostram o mapa. Ao selecionar uma mesa, um modal acessível exibe tipo e valor (se cadastrado), oferece uma ação de solicitação demonstrativa e permite fechar ou voltar para trocar a escolha. A seleção colorida permanece no mapa. A interação é local: disponibilidade não é consultada, e nenhum pedido é enviado ou confirmado. A imagem original fica disponível no painel como referência; os preços nela impressos não foram usados. Categorias, quantidades e valores são demonstrativos e precisam validação.
- O editor demonstrativo da galeria oferece vínculo opcional com uma edição passada. Mídias publicadas vinculadas aparecem na galeria geral e no detalhe daquele evento; um item ilustrativo pré-cadastrado demonstra essa relação. Edições locais do painel não alteram as páginas públicas.
- Pesque-solte, pesque-pague, suítes para locação e locação do espaço aparecem como serviços separados da agenda. Regras, estrutura, preços e disponibilidade ainda precisam ser informados.
- A seleção de mesas e os pedidos de disponibilidade são protótipos locais. Não há compra de ingressos; nenhum pedido é enviado, salvo, cobrado ou confirmado. A seleção não consulta nem garante disponibilidade real.
- O painel administrativo não autentica usuários. A publicação altera somente a prévia local; imagens escolhidas ficam em memória no navegador e não são enviadas nem persistidas.
- O contato oficial geral é o WhatsApp `(41) 99544-4510` e o endereço é `Rua Alameda da Granja 72, Pontal do Paraná, PR, Brazil`. O telefone `(41) 99865-2797` do cartaz do Baile é específico daquele evento; não substitui o canal geral.
- O repositório não contém backend, autenticação nem armazenamento de mídia. Stack e servidor serão decididos depois da aprovação do protótipo; PHP segue como opção viável se o ambiente de hospedagem do cliente suportar uma versão mantida e banco compatível.