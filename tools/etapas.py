# Gera o "passo a passo" de cada serviço do catálogo (campo "etapas").
# Linguagem para o cliente final: o que acontece em cada etapa, do primeiro contato à entrega.
import json, re, sys
P = sys.argv[1] if len(sys.argv) > 1 else 'data/catalogo.json'
cat = json.load(open(P, encoding='utf-8'))

def E(*pares):
    return [{'t': t, 'd': d} for t, d in pares]

def obj(nome):
    return re.sub(r'^[^-]+ - ', '', nome).strip()

INICIO = ('Conversa e análise do caso', 'Entendemos o que você precisa, olhamos os documentos que você já tem e confirmamos o caminho mais curto.')
DOCS = ('Lista de documentos', 'Você recebe a lista do que é necessário para o seu caso e nos envia por WhatsApp ou e-mail.')
ACOMP = ('Acompanhamento', 'Cuidamos das exigências e você recebe notícia de cada andamento, sem precisar correr atrás.')

ESPEC = {
    1: E(INICIO, ('Agendamento da visita', 'Combinamos o dia da equipe em campo, com acesso ao imóvel e um responsável para indicar as divisas.'),
         ('Levantamento em campo', 'Medição com equipamentos de topografia de precisão e drone, registrando divisas, construções e confrontantes.'),
         ('Processamento dos dados', 'Os pontos medidos viram a planta do imóvel, com área, perímetro e coordenadas.'),
         ('Entrega', 'Você recebe a planta e os arquivos, prontos para a próxima etapa da regularização.')),
    2: E(INICIO, ('Conferência do projeto', 'Analisamos o projeto aprovado para saber exatamente o que será marcado no terreno.'),
         ('Locação em campo', 'Marcamos no terreno os pontos da obra, dos lotes ou das divisas com equipamento de precisão.'),
         ('Conferência final', 'Revisamos as marcações com você ou com o responsável pela obra.'),
         ('Entrega', 'Você recebe o registro da locação para seguir com a obra ou o processo.')),
    3: E(INICIO, ('Agendamento da visita', 'Combinamos o dia para medir a construção por dentro e por fora.'),
         ('Medição da edificação', 'Medimos cômodos, paredes, aberturas e alturas com equipamentos de precisão.'),
         ('Desenho técnico', 'A medição vira a planta da construção como ela existe hoje.'),
         ('Entrega', 'Você recebe a planta, base para aprovação, habite-se ou averbação.')),
    82: E(('Agendamento', 'Combinamos o dia, o local e o que precisa ser medido ou marcado.'),
          ('Equipe em campo', 'Um dia de trabalho com topógrafo e equipamentos de precisão.'),
          ('Registro do trabalho', 'Os dados do dia são organizados e conferidos.'),
          ('Entrega', 'Você recebe os dados ou as marcações combinadas.')),
    6: E(INICIO, ('Levantamento topográfico', 'Medimos o imóvel e as divisas com os vizinhos, base de todo o processo.'),
         ('Planta e memorial descritivo', 'Elaboramos a planta e o memorial com as medidas e a área exatas, com responsabilidade técnica (ART/RRT).'),
         ('Assinaturas dos confrontantes', 'Orientamos a coleta da anuência dos vizinhos, que confirma as divisas.'),
         ('Entrega para o processo', 'O projeto segue para a prefeitura, o cartório ou o processo judicial de usucapião.')),
    11: E(INICIO, DOCS, ('Análise da posse', 'Conferimos o tempo de posse, as provas e a modalidade de usucapião que se aplica ao caso.'),
          ('Elaboração da petição', 'Redigimos a peça com os fatos, os documentos e o pedido de reconhecimento da propriedade.'),
          ('Entrega e protocolo', 'A petição é protocolada no cartório ou no fórum, conforme o caminho escolhido.')),
    13: E(INICIO, ('Levantamento com GNSS', 'Medimos os vértices do imóvel rural com receptores de satélite de alta precisão.'),
          ('Peças técnicas', 'Elaboramos planta, memorial e planilhas no padrão exigido pelo INCRA, com ART.'),
          ('Certificação no SIGEF', 'Enviamos o georreferenciamento para a certificação do INCRA.'),
          ('Entrega', 'Você recebe o georreferenciamento certificado, pronto para averbar na matrícula.')),
    14: E(INICIO, ('Levantamento do imóvel', 'Medimos a área total e a situação atual de cada parte.'),
          ('Proposta de divisão', 'Desenhamos a divisão com os herdeiros, respeitando o que foi combinado entre a família.'),
          ('Planta e memoriais', 'Cada parte ganha planta e memorial descritivo próprios, com ART.'),
          ('Aprovação e entrega', 'O projeto segue para aprovação e depois para a escritura ou o processo de divisão.')),
    15: E(INICIO, ('Levantamento do terreno', 'Medimos o terreno e verificamos as regras de tamanho mínimo de lote da sua cidade.'),
          ('Projeto de desmembramento', 'Desenhamos os novos lotes com planta e memorial de cada um, com ART.'),
          ('Aprovação na prefeitura', 'Protocolamos e acompanhamos o processo até a aprovação.'),
          ('Registro', 'Com a aprovação, seguimos para o cartório abrir as matrículas novas.')),
    16: E(INICIO, ('Levantamento dos lotes', 'Medimos os terrenos que serão unidos.'),
          ('Projeto de remembramento', 'Elaboramos a planta e o memorial do novo terreno único, com ART.'),
          ('Aprovação na prefeitura', 'Protocolamos e acompanhamos até a aprovação.'),
          ('Registro', 'Com a aprovação, o cartório unifica as matrículas.')),
    17: E(INICIO, ('Levantamento do núcleo', 'Medimos o bairro ou o núcleo: lotes, ruas, construções e áreas públicas.'),
          ('Cadastro dos moradores', 'Organizamos as informações de cada ocupante e de cada lote.'),
          ('Projeto de regularização', 'Elaboramos o projeto urbanístico e os memoriais exigidos pela Lei da REURB, com ART.'),
          ('Aprovação no município', 'Acompanhamos o processo na prefeitura até a emissão da CRF.'),
          ('Registro', 'A CRF vai ao cartório e cada família recebe a matrícula do seu lote.')),
    24: E(INICIO, ('Medição da obra existente', 'Medimos a construção como ela está hoje.'),
          ('Projeto arquitetônico', 'Desenhamos plantas, cortes e fachadas no padrão da prefeitura, com ART/RRT.'),
          ('Ajustes da legislação', 'Conferimos recuos, taxa de ocupação e demais regras e apontamos o que precisa de atenção.'),
          ('Entrega', 'Você recebe o projeto pronto para aprovação e habite-se.')),
    25: E(INICIO, ('Programa de necessidades', 'Definimos com você os ambientes, o estilo e o orçamento da obra.'),
          ('Estudo preliminar', 'Apresentamos a primeira proposta de planta e volume para seus ajustes.'),
          ('Projeto legal', 'Detalhamos o projeto no padrão da prefeitura, com ART/RRT.'),
          ('Entrega', 'Você recebe o projeto pronto para aprovar e começar a obra.')),
    32: E(INICIO, DOCS, ('Vistoria da obra', 'Conferimos se a construção corresponde ao projeto aprovado e apontamos ajustes, se houver.'),
          ('Protocolo do pedido', 'Montamos e protocolamos o processo de habite-se na prefeitura.'),
          ('Vistoria da prefeitura', 'Acompanhamos a fiscalização e respondemos às exigências.'),
          ('Emissão do habite-se', 'Você recebe o habite-se, pronto para averbar a construção na matrícula.')),
    36: E(INICIO, DOCS, ('Mapeamento da área', 'Delimitamos o imóvel, as áreas de preservação e a reserva legal.'),
          ('Inscrição no CAR', 'Fazemos o cadastro ambiental no sistema oficial.'),
          ('Entrega', 'Você recebe o recibo do CAR, exigido para financiamento e para vender o imóvel rural.')),
    44: E(INICIO, DOCS, ('Conferência do habite-se', 'Conferimos se o habite-se e a área construída batem com a matrícula.'),
          ('Certidões', 'Providenciamos a CND da obra (INSS) e as demais certidões exigidas.'),
          ('Protocolo no cartório', 'Protocolamos o pedido de averbação no Registro de Imóveis.'), ACOMP,
          ('Matrícula atualizada', 'A construção passa a constar na matrícula do imóvel.')),
    49: E(INICIO, ('Conferência da escritura', 'Conferimos a escritura, o ITBI pago e as certidões.'),
          ('Protocolo no cartório', 'Protocolamos o registro da compra no Registro de Imóveis.'), ACOMP,
          ('Imóvel no seu nome', 'Você recebe a matrícula atualizada com o imóvel no nome do comprador.')),
    50: E(INICIO, ('Conferência da escritura', 'Conferimos a escritura de doação, o ITCD pago e as certidões.'),
          ('Protocolo no cartório', 'Protocolamos o registro da doação no Registro de Imóveis.'), ACOMP,
          ('Matrícula atualizada', 'O imóvel passa para o nome de quem recebeu a doação.')),
    51: E(INICIO, ('Conferência do processo', 'Conferimos a sentença ou o reconhecimento extrajudicial, a planta e o memorial.'),
          ('Protocolo no cartório', 'Protocolamos o registro da usucapião no Registro de Imóveis.'), ACOMP,
          ('Matrícula no seu nome', 'O cartório abre ou atualiza a matrícula em nome do novo proprietário.')),
    52: E(INICIO, ('Conferência do inventário', 'Conferimos a escritura ou o formal de partilha, o ITCD e as certidões.'),
          ('Protocolo no cartório', 'Protocolamos o registro da partilha no Registro de Imóveis.'), ACOMP,
          ('Matrícula atualizada', 'O imóvel passa para o nome dos herdeiros.')),
    56: E(INICIO, DOCS, ('Certidões e ITBI', 'Reunimos as certidões das partes e do imóvel e orientamos o pagamento do ITBI.'),
          ('Minuta da escritura', 'Preparamos a escritura com o Cartório de Notas e revisamos com você.'),
          ('Assinatura', 'Comprador e vendedor assinam no cartório, em um só dia.'),
          ('Próximo passo', 'A escritura segue para o registro, que coloca o imóvel no nome do comprador.')),
    57: E(INICIO, DOCS, ('Certidões e ITCD', 'Reunimos as certidões e orientamos o imposto estadual da doação.'),
          ('Minuta da escritura', 'Preparamos a escritura de doação com o Cartório de Notas.'),
          ('Assinatura', 'As partes assinam no cartório.'),
          ('Próximo passo', 'A escritura segue para o registro na matrícula.')),
    58: E(INICIO, DOCS, ('Planta e memorial', 'Conferimos o levantamento, a planta e o memorial com ART.'),
          ('Ata notarial', 'O tabelião registra em ata o tempo e a forma da posse, com as provas.'),
          ('Protocolo no Registro de Imóveis', 'Ata, planta e documentos seguem para o pedido de usucapião extrajudicial.'),
          ACOMP, ('Imóvel no seu nome', 'Reconhecida a usucapião, o imóvel é registrado em seu nome.')),
    59: E(INICIO, DOCS, ('Levantamento dos bens', 'Relacionamos os bens, as dívidas e os herdeiros.'),
          ('ITCD', 'Orientamos a declaração e o pagamento do imposto estadual.'),
          ('Escritura de inventário', 'Preparamos a escritura com o Cartório de Notas e o advogado.'),
          ('Assinatura', 'Herdeiros assinam no cartório; depois a partilha segue para o registro.')),
    61: E(INICIO, DOCS, ('Cadastro da obra', 'Regularizamos o cadastro da obra no sistema da Receita Federal.'),
          ('Cálculo e guias', 'Apuramos o valor devido e emitimos as guias, quando houver.'),
          ('Emissão da CND', 'Você recebe a certidão negativa, exigida para averbar a construção.')),
    62: E(INICIO, DOCS, ('Declaração do ITCD', 'Preenchemos a declaração do imposto de herança ou doação na Secretaria da Fazenda.'),
          ('Guia de pagamento', 'Você recebe a guia com o valor calculado pelo Estado.'),
          ('Certidão de quitação', 'Após o pagamento, emitimos a certidão para a escritura ou o registro.')),
    63: E(INICIO, DOCS, ('Declaração do ITBI', 'Preenchemos a declaração da compra na prefeitura.'),
          ('Guia de pagamento', 'Você recebe a guia com o valor calculado pelo município.'),
          ('Comprovante', 'Com o pagamento, o comprovante segue para a escritura.')),
    64: E(INICIO, DOCS, ('Atualização no SNCR', 'Atualizamos os dados do imóvel rural no cadastro do INCRA.'),
          ('Emissão do CCIR', 'Emitimos o certificado e a taxa, quando houver.'),
          ('Entrega', 'Você recebe o CCIR, exigido para vender, financiar ou desmembrar o imóvel rural.')),
    65: E(INICIO, DOCS, ('Declaração do ITR', 'Preenchemos a declaração anual do imóvel rural.'),
          ('Envio à Receita', 'Transmitimos a declaração no prazo.'),
          ('Comprovante', 'Você recebe o recibo e a guia do imposto, quando houver.')),
    76: E(INICIO, DOCS, ('Planta e memorial', 'Providenciamos o levantamento e a planta do imóvel com ART.'),
          ('Petição inicial', 'O processo é preparado com as provas da posse e protocolado no fórum.'),
          ('Citações e manifestações', 'Acompanhamos as intimações dos vizinhos, do município, do Estado e da União.'),
          ('Sentença', 'Com a sentença favorável, segue o registro do imóvel em seu nome.')),
    78: E(INICIO, DOCS, ('Partilha dos bens', 'Organizamos o acordo de divisão dos bens do casal.'),
          ('Minuta da escritura', 'Preparamos a escritura com o Cartório de Notas e o advogado.'),
          ('Assinatura', 'O casal assina no cartório; depois a partilha segue para o registro.')),
    79: E(INICIO, ('Conferência da escritura', 'Conferimos a escritura de divórcio e a partilha.'),
          ('Protocolo no cartório', 'Protocolamos o registro no Registro de Imóveis.'), ACOMP,
          ('Matrícula atualizada', 'Os imóveis passam para o nome de quem ficou com cada um.')),
    90: E(INICIO, DOCS, ('Protocolo da REURB', 'Protocolamos o requerimento e o projeto de regularização no município.'),
          ('Análise e exigências', 'Acompanhamos a análise técnica e respondemos às exigências.'),
          ('Emissão da CRF', 'O município emite a Certidão de Regularização Fundiária.'),
          ('Próximo passo', 'A CRF segue para o cartório registrar os lotes.')),
    95: E(INICIO, DOCS, ('Protocolo no Corpo de Bombeiros', 'Protocolamos o projeto de prevenção e combate a incêndio.'),
          ('Análise e exigências', 'Acompanhamos a análise e fazemos os ajustes pedidos.'),
          ('Vistoria', 'Acompanhamos a vistoria no imóvel.'),
          ('AVCB', 'Você recebe o Auto de Vistoria do Corpo de Bombeiros.')),
}

def generico(s):
    n, a, cod = obj(s['nome']), s['area'], s['cod']
    nome = s['nome']
    if nome.startswith('Projeto - '):
        return E(INICIO, ('Levantamento das informações', 'Reunimos a medição, os documentos e as regras que valem para este projeto.'),
                 ('Elaboração do projeto', 'Desenvolvemos o projeto com planta, memorial e responsabilidade técnica (ART/RRT).'),
                 ('Revisão com você', 'Apresentamos o projeto e fazemos os ajustes antes do protocolo.'),
                 ('Entrega', 'Você recebe o projeto pronto para aprovação nos órgãos ou para a próxima etapa.'))
    if nome.startswith('Laudo - '):
        return E(INICIO, ('Vistoria', 'Visitamos o imóvel e registramos as informações e as fotos necessárias.'),
                 ('Análise técnica', 'Estudamos os documentos, a legislação e os dados coletados.'),
                 ('Elaboração do laudo', 'Redigimos o laudo com conclusão clara e responsabilidade técnica (ART).'),
                 ('Entrega', 'Você recebe o laudo assinado, pronto para usar no processo.'))
    if nome.startswith('Prefeitura - Aprovação'):
        return E(INICIO, DOCS, ('Conferência do projeto', 'Conferimos o projeto com as regras da prefeitura antes de protocolar, para evitar devolução.'),
                 ('Protocolo', 'Protocolamos o pedido de aprovação na prefeitura.'),
                 ('Análise e exigências', 'Acompanhamos a análise e respondemos a cada exigência.'),
                 ('Aprovação', 'Você recebe o projeto aprovado, pronto para a próxima etapa.'))
    if nome.startswith('Prefeitura - '):
        return E(INICIO, DOCS, ('Montagem do processo', 'Preparamos os requerimentos e os documentos do processo.'),
                 ('Protocolo', 'Protocolamos o processo no órgão responsável.'), ACOMP,
                 ('Emissão', 'Você recebe o documento emitido.'))
    if nome.startswith('CRI - '):
        tipo = 'a averbação' if 'Averbação' in nome else 'o registro'
        return E(INICIO, DOCS, ('Conferência e certidões', f'Conferimos a matrícula e reunimos as certidões exigidas para {tipo}.'),
                 ('Protocolo no cartório', f'Protocolamos o pedido de {tipo[2:]} no Registro de Imóveis.'), ACOMP,
                 ('Matrícula atualizada', 'Você recebe a certidão da matrícula já atualizada.'))
    if nome.startswith('CN - '):
        return E(INICIO, DOCS, ('Certidões e impostos', 'Reunimos as certidões das partes e do imóvel e orientamos os impostos devidos.'),
                 ('Minuta da escritura', 'Preparamos a minuta com o Cartório de Notas e revisamos com você.'),
                 ('Assinatura', 'As partes assinam no cartório, em um só dia.'),
                 ('Próximo passo', 'A escritura segue para o registro na matrícula do imóvel.'))
    if nome.startswith('Petição - '):
        return E(INICIO, DOCS, ('Análise jurídica', 'Estudamos os documentos e definimos a melhor estratégia para o caso.'),
                 ('Elaboração da petição', 'Redigimos a petição com os fatos, as provas e os pedidos.'),
                 ('Protocolo', 'A petição é protocolada no órgão competente.'))
    if nome.startswith('Fórum - '):
        return E(INICIO, DOCS, ('Preparação do processo', 'Reunimos provas, plantas e documentos do caso.'),
                 ('Ajuizamento', 'Protocolamos o processo no fórum.'),
                 ('Andamento', 'Acompanhamos prazos, audiências e manifestações, com notícias a cada fase.'),
                 ('Sentença e registro', 'Com a decisão, seguimos para o registro no cartório.'))
    if 'COPASA' in nome:
        return E(INICIO, DOCS, ('Pedido de diretrizes', 'Protocolamos o pedido de diretrizes técnicas na concessionária.'), ACOMP,
                 ('Entrega', 'Você recebe a DTB, exigida para aprovar loteamentos e empreendimentos.'))
    return E(INICIO, DOCS, ('Execução', 'Executamos o serviço combinado.'), ACOMP, ('Entrega', 'Você recebe o documento final.'))

for s in cat['servicos']:
    s['etapas'] = ESPEC.get(s['cod']) or generico(s)
    if s['cod'] == 60 and not s.get('descricao'):
        s['descricao'] = 'Se refere à montagem, protocolo e acompanhamento do processo para emissão da CPU (Certidão de Parâmetros Urbanísticos) junto à Prefeitura. Tempo de entrega estimado de {prazo} dias após a conclusão da etapa anterior.'
json.dump(cat, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok', len(cat['servicos']), sum(len(s['etapas']) for s in cat['servicos']))
