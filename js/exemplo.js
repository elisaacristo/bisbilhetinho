const foto = (emoji, a, b) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><text x="300" y="470" font-size="250" text-anchor="middle">${emoji}</text></svg>`);
export const exemplo = () => ({
  de: 'Bia', para: 'Vó Cida', titulo: 'pra minha vó Cida', capa: foto('🌻', '#ffd86b', '#ff6b5e'),
  texto: 'oi, vó\n\neu queria te dizer um monte de coisa e nenhuma cabia numa mensagem normal, então fiz essa cartinha.\n\nobrigada pelo bolo de fubá, pelas histórias repetidas e por sempre perguntar se eu já comi.\n\nvai descendo que tem mais 💛',
  chuva: '💛', musica: '', tema: { id: 'bisbilhote' },
  contador: { on: true, data: '2001-06-12', frase: 'desde que eu ganhei a melhor vó do mundo' },
  arvore: { on: true, estilo: 'ipe', titulo: 'Nosso ipê', fotos: [
    { src: foto('☕', '#b9a7ff', '#6b4fd8'), legenda: 'café da tarde' },
    { src: foto('🏖️', '#8fe3ff', '#3a7bd5'), legenda: 'aquelas férias' },
    { src: foto('🐶', '#ffc3a0', '#ff6b5e'), legenda: 'o Bolinha' },
    { src: foto('🎂', '#ffe58f', '#e8890c'), legenda: 'seus 80 anos' } ] },
  abra: [
    { quando: 'estiver com saudade', foto: foto('🫂', '#b9a7ff', '#1d1633'), texto: 'me liga, vó. eu atendo até no meio da aula.' },
    { quando: 'precisar rir', foto: foto('🤪', '#ffd86b', '#ff6b5e'), texto: 'lembra quando a senhora mandou áudio de 4 minutos pro pedreiro achando que era eu' },
    { quando: 'não conseguir dormir', foto: foto('🌙', '#3b2d6b', '#1d1633'), texto: 'fecha o olho e pensa na gente na varanda ouvindo a chuva.' },
    { quando: 'estiver triste', foto: foto('🌷', '#ffc3d8', '#c43d78'), texto: 'vai passar. e até passar eu fico aqui com você.' } ],
});
