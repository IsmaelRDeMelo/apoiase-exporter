function pad(n) {
  return String(n).padStart(2, '0');
}

function daysAgo(n, h = 10, m = 15) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(h)}:${pad(m)}`;
}

export function buildDemoCSV() {
  const header =
    '"ID","Apoiador","Email","Valor","Recompensa","Apoios Efetuados","Total Apoiado","Tipo","Status da Promessa","Visibilidade","Data da Última Mudança no Status da Promessa"';

  const rows = [
    ['A101B202C303001', 'Antonio Ismael Rodrigues de Melo', 'antonio.melo@example.com', 65, 60, 14, 910, 'Cartão', 'Ativo', 'Público', daysAgo(180, 9, 12)],
    ['A101B202C303002', 'Fabio Akita', 'fabio.akita@example.com', 100, 100, 24, 2400, 'Cartão', 'Ativo', 'Público', daysAgo(320, 8, 51)],
    ['A101B202C303003', 'Beatriz Almeida dos Santos', 'beatriz.s@example.com', 60, 60, 6, 360, 'PIX', 'Ativo', 'Público', daysAgo(12, 14, 22)],
    ['A101B202C303004', 'Gustavo Henrique da Costa', 'gustavo.costa@example.com', 75, 60, 3, 225, 'Boleto', 'Aguardando Confirmação', 'Público', daysAgo(5, 11, 40)],
    ['A101B202C303005', 'Camila Ferreira de Souza', 'camila.f@example.com', 60, 60, 5, 300, 'Cartão', 'Inadimplente', 'Público', daysAgo(21, 16, 5)],
    ['A101B202C303006', 'Leon Scott Kennedy', 'leon.k@example.com', 80, 60, 8, 640, 'Cartão', 'Ativo', 'Público', daysAgo(64, 22, 10)],

    ['B202C303D404001', 'Lucas Gabriel Oliveira', 'lucas.o@example.com', 18, 18, 9, 162, 'PIX', 'Ativo', 'Público', daysAgo(95, 10, 30)],
    ['B202C303D404002', 'Mariana da Silva Pereira', 'mariana.sp@example.com', 18, 18, 7, 126, 'Cartão', 'Ativo', 'Público', daysAgo(19, 13, 45)],
    ['B202C303D404003', 'Rafael Augusto Mendes', 'rafa.mendes@example.com', 25, 18, 4, 100, 'Cartão', 'Ativo', 'Público', daysAgo(42, 7, 55)],
    ['B202C303D404004', 'Juliana dos Reis Lima', 'juliana.lima@example.com', 18, 18, 2, 36, 'PIX', 'Aguardando Confirmação', 'Público', daysAgo(3, 18, 20)],
    ['B202C303D404005', 'Bruno César Carvalho', 'bruno.cc@example.com', 35, 35, 11, 385, 'Cartão', 'Ativo', 'Público', daysAgo(210, 9, 0)],
    ['B202C303D404006', 'Fernanda Ribeiro da Rocha', 'fernanda.r@example.com', 18, 18, 3, 54, 'Boleto', 'Desativado', 'Público', daysAgo(14, 15, 12)],
    ['B202C303D404007', 'Diego Martins', 'diego.m@example.com', 18, 18, 1, 18, 'Boleto', 'Inadimplente', 'Público', daysAgo(48, 8, 44)],
    ['B202C303D404008', 'Ada Wong', 'ada.w@example.com', 18, 18, 12, 216, 'PIX', 'Ativo', 'Público', daysAgo(38, 19, 59)],
    ['B202C303D404009', 'Thiago Nogueira', 'thiago.n@example.com', 20, 18, 5, 100, 'Cartão', 'Desativado', 'Público', daysAgo(9, 12, 18)],

    ['C303D404E505001', 'Rafa Silva', 'rafa.silva.1@example.com', 7, 7, 10, 70, 'PIX', 'Ativo', 'Público', daysAgo(140, 11, 5)],
    ['C303D404E505002', 'Rafa Silva', 'rafa.silva.alt@example.com', 7, 7, 2, 14, 'Cartão', 'Ativo', 'Público', daysAgo(25, 17, 30)],
    ['C303D404E505003', 'Helena Duarte do Carmo', 'helena.carmo@example.com', 7, 7, 6, 42, 'PIX', 'Ativo', 'Público', daysAgo(4, 9, 42)],
    ['C303D404E505004', 'Pedro Paulo das Neves', 'pedro.neves@example.com', 10, 7, 4, 40, 'Cartão', 'Ativo', 'Público', daysAgo(88, 20, 11)],
    ['C303D404E505005', 'Larissa Gomes', 'larissa.g@example.com', 7, 7, 1, 7, 'Boleto', 'Aguardando Confirmação', 'Público', daysAgo(2, 10, 0)],
    ['C303D404E505006', 'Marcelo Antunes', 'marcelo.a@example.com', 7, 7, 3, 21, 'PIX', 'Inadimplente', 'Público', daysAgo(16, 14, 15)],
    ['C303D404E505007', 'Amanda Castro', 'amanda.c@example.com', 12, 12, 8, 96, 'Cartão', 'Ativo', 'Público', daysAgo(52, 8, 30)],
    ['C303D404E505008', 'Marvin', 'marvin@example.com', 7, 7, 5, 35, 'PIX', 'Desativado', 'Público', daysAgo(11, 21, 5)],
    ['C303D404E505009', 'Vinícius Eduardo Teixeira', 'vinicius.t@example.com', 7, 7, 3, 21, 'PIX', 'Inadimplente', 'Público', ''],

    ['D404E505F606001', 'João Pedro di Martino', 'joao.martino@example.com', 5, 5, 18, 90, 'PIX', 'Ativo', 'Público', daysAgo(250, 9, 30)],
    ['D404E505F606002', 'Sofia Cardoso', 'sofia.c@example.com', 5, 5, 7, 35, 'Cartão', 'Ativo', 'Público', daysAgo(35, 15, 22)],
    ['D404E505F606003', 'Luis Sera', 'luis.s@example.com', 5, 5, 4, 20, 'Boleto', 'Desativado', 'Público', daysAgo(7, 23, 14)],
  ];

  const lines = [header];
  for (const r of rows) {
    lines.push(r.map((c) => (typeof c === 'number' ? String(c) : `"${String(c).replace(/"/g, '""')}"`)).join(','));
  }
  return lines.join('\n');
}
