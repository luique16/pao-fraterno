/* =========================================================
   Pão Fraterno — Dados mockados (sem backend)
   Usado pela Home (lista pública) e pela Área da equipe (gerenciamento).
   ========================================================= */

// Categorias e níveis de urgência disponíveis (fonte única de verdade).
const CATEGORIAS = ['Alimentos', 'Higiene', 'Roupas', 'Embalagens e materiais'];

const URGENCIAS = [
  { valor: 'urgente', rotulo: 'Urgente', ordem: 0 },
  { valor: 'necessario', rotulo: 'Necessário', ordem: 1 },
  { valor: 'suficiente', rotulo: 'Suficiente', ordem: 2 },
];

// Itens de arrecadação (mock). A ordem de exibição segue a urgência.
const ITENS_MOCK = [
  { id: 1, nome: 'Óleo de cozinha', categoria: 'Alimentos', urgencia: 'urgente' },
  { id: 2, nome: 'Legumes (cenoura, batata, chuchu)', categoria: 'Alimentos', urgencia: 'urgente' },
  { id: 3, nome: 'Embalagens descartáveis para marmita', categoria: 'Embalagens e materiais', urgencia: 'necessario' },
  { id: 4, nome: 'Kits de higiene', categoria: 'Higiene', urgencia: 'necessario' },
  { id: 5, nome: 'Agasalhos adultos', categoria: 'Roupas', urgencia: 'necessario' },
  { id: 6, nome: 'Arroz', categoria: 'Alimentos', urgencia: 'suficiente' },
];

// Avisos do mural (mock).
const AVISOS_MOCK = [
  {
    id: 1,
    titulo: 'Montagem de kits de higiene na sexta',
    data: '28/11/2026 · esta semana',
    conteudo:
      'Precisamos de voluntários para montar os kits de higiene na sexta-feira, 04/12. Não é preciso experiência: basta vontade de ajudar. Chame os amigos!',
  },
  {
    id: 2,
    titulo: 'Obrigado pelas doações de agasalhos',
    data: '21/11/2026 · semana passada',
    conteudo:
      'A arrecadação de agasalhos da semana passada foi um sucesso. Obrigado a todos que doaram. Já distribuímos boa parte na sexta, 21/11.',
  },
  {
    id: 3,
    titulo: 'Sopa de legumes na sexta: faltam legumes',
    data: '14/11/2026 · há 2 semanas',
    conteudo:
      'Vamos preparar sopa de legumes na sexta, 04/12, e ainda faltam cenoura, batata e chuchu. Qualquer quantidade ajuda na nossa cozinha.',
  },
];

// Chave PIX mockada.
const CHAVE_PIX = 'pix@paofraterno.org.br';

// Data exibida na lista pública. O painel atualiza em memória ao salvar ou excluir itens.
let LISTA_ATUALIZADA_EM = '28/11/2026';

// Formata uma data (Date ou string de data) como dd/mm/aaaa.
function formatarDataBR(data) {
  const d = data instanceof Date ? data : new Date(data);
  if (isNaN(d.getTime())) return String(data);
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${d.getFullYear()}`;
}

// Mapa auxiliar urgência -> metadados (classe CSS e rótulo).
const URGENCIA_INFO = URGENCIAS.reduce((acc, u) => {
  acc[u.valor] = u;
  return acc;
}, {});
