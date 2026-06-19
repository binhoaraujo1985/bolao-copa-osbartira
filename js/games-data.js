// =====================================================
// COPA DO MUNDO 2026 - Tabela oficial completa
// Fonte: FIFA / Al Jazeera (schedule completo)
// Horários em Brasília (BRT = ET + 1h)
// =====================================================

const COPA_2026_GAMES = [

  // ==================== GRUPO A ====================
  // México 🇲🇽 | África do Sul 🇿🇦 | Coreia do Sul 🇰🇷 | República Tcheca 🇨🇿

  // 1ª Rodada
  { homeTeam:'México',        homeFlag:'🇲🇽', awayTeam:'África do Sul', awayFlag:'🇿🇦', date:'2026-06-11T16:00:00', round:'groups_1', group:'A' },
  { homeTeam:'Coreia do Sul', homeFlag:'🇰🇷', awayTeam:'República Tcheca',      awayFlag:'🇨🇿', date:'2026-06-11T23:00:00', round:'groups_1', group:'A' },
  // 2ª Rodada
  { homeTeam:'República Tcheca',      homeFlag:'🇨🇿', awayTeam:'África do Sul', awayFlag:'🇿🇦', date:'2026-06-18T13:00:00', round:'groups_2', group:'A' },
  { homeTeam:'México',        homeFlag:'🇲🇽', awayTeam:'Coreia do Sul', awayFlag:'🇰🇷', date:'2026-06-18T22:00:00', round:'groups_2', group:'A' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'República Tcheca',      homeFlag:'🇨🇿', awayTeam:'México',        awayFlag:'🇲🇽', date:'2026-06-24T22:00:00', round:'groups_3', group:'A' },
  { homeTeam:'África do Sul', homeFlag:'🇿🇦', awayTeam:'Coreia do Sul', awayFlag:'🇰🇷', date:'2026-06-24T22:00:00', round:'groups_3', group:'A' },

  // ==================== GRUPO B ====================
  // Canadá 🇨🇦 | Catar 🇶🇦 | Suíça 🇨🇭 | Bósnia e Herzegovina 🇧🇦

  // 1ª Rodada
  { homeTeam:'Canadá',             homeFlag:'🇨🇦', awayTeam:'Bósnia e Herzegovina', awayFlag:'🇧🇦', date:'2026-06-12T16:00:00', round:'groups_1', group:'B' },
  { homeTeam:'Catar',              homeFlag:'🇶🇦', awayTeam:'Suíça',                awayFlag:'🇨🇭', date:'2026-06-13T16:00:00', round:'groups_1', group:'B' },
  // 2ª Rodada
  { homeTeam:'Suíça',              homeFlag:'🇨🇭', awayTeam:'Bósnia e Herzegovina', awayFlag:'🇧🇦', date:'2026-06-18T16:00:00', round:'groups_2', group:'B' },
  { homeTeam:'Canadá',             homeFlag:'🇨🇦', awayTeam:'Catar',                awayFlag:'🇶🇦', date:'2026-06-18T19:00:00', round:'groups_2', group:'B' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Suíça',              homeFlag:'🇨🇭', awayTeam:'Canadá',               awayFlag:'🇨🇦', date:'2026-06-24T16:00:00', round:'groups_3', group:'B' },
  { homeTeam:'Bósnia e Herzegovina', homeFlag:'🇧🇦', awayTeam:'Catar',              awayFlag:'🇶🇦', date:'2026-06-24T16:00:00', round:'groups_3', group:'B' },

  // ==================== GRUPO C ====================
  // Brasil 🇧🇷 | Marrocos 🇲🇦 | Escócia 🏴󠁧󠁢󠁳󠁣󠁴󠁿 | Haiti 🇭🇹

  // 1ª Rodada
  { homeTeam:'Brasil',   homeFlag:'🇧🇷', awayTeam:'Marrocos', awayFlag:'🇲🇦', date:'2026-06-13T19:00:00', round:'groups_1', group:'C' },
  { homeTeam:'Haiti',    homeFlag:'🇭🇹', awayTeam:'Escócia',  awayFlag:'🏴󠁧󠁢󠁳󠁣󠁴󠁿', date:'2026-06-13T22:00:00', round:'groups_1', group:'C' },
  // 2ª Rodada
  { homeTeam:'Escócia',  homeFlag:'🏴󠁧󠁢󠁳󠁣󠁴󠁿', awayTeam:'Marrocos', awayFlag:'🇲🇦', date:'2026-06-19T19:00:00', round:'groups_2', group:'C' },
  { homeTeam:'Brasil',   homeFlag:'🇧🇷', awayTeam:'Haiti',    awayFlag:'🇭🇹', date:'2026-06-19T22:00:00', round:'groups_2', group:'C' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Escócia',  homeFlag:'🏴󠁧󠁢󠁳󠁣󠁴󠁿', awayTeam:'Brasil',   awayFlag:'🇧🇷', date:'2026-06-24T19:00:00', round:'groups_3', group:'C' },
  { homeTeam:'Marrocos', homeFlag:'🇲🇦', awayTeam:'Haiti',    awayFlag:'🇭🇹', date:'2026-06-24T19:00:00', round:'groups_3', group:'C' },

  // ==================== GRUPO D ====================
  // Estados Unidos 🇺🇸 | Turquia 🇹🇷 | Paraguai 🇵🇾 | Austrália 🇦🇺

  // 1ª Rodada
  { homeTeam:'Estados Unidos', homeFlag:'🇺🇸', awayTeam:'Paraguai',  awayFlag:'🇵🇾', date:'2026-06-12T22:00:00', round:'groups_1', group:'D' },
  { homeTeam:'Austrália',      homeFlag:'🇦🇺', awayTeam:'Turquia',   awayFlag:'🇹🇷', date:'2026-06-14T01:00:00', round:'groups_1', group:'D' },
  // 2ª Rodada
  { homeTeam:'Estados Unidos', homeFlag:'🇺🇸', awayTeam:'Austrália', awayFlag:'🇦🇺', date:'2026-06-19T16:00:00', round:'groups_2', group:'D' },
  { homeTeam:'Turquia',        homeFlag:'🇹🇷', awayTeam:'Paraguai',  awayFlag:'🇵🇾', date:'2026-06-20T01:00:00', round:'groups_2', group:'D' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Turquia',        homeFlag:'🇹🇷', awayTeam:'Estados Unidos', awayFlag:'🇺🇸', date:'2026-06-25T23:00:00', round:'groups_3', group:'D' },
  { homeTeam:'Paraguai',       homeFlag:'🇵🇾', awayTeam:'Austrália',      awayFlag:'🇦🇺', date:'2026-06-25T23:00:00', round:'groups_3', group:'D' },

  // ==================== GRUPO E ====================
  // Alemanha 🇩🇪 | Costa do Marfim 🇨🇮 | Equador 🇪🇨 | Curaçao 🇨🇼

  // 1ª Rodada
  { homeTeam:'Alemanha',        homeFlag:'🇩🇪', awayTeam:'Curaçao',         awayFlag:'🇨🇼', date:'2026-06-14T14:00:00', round:'groups_1', group:'E' },
  { homeTeam:'Costa do Marfim', homeFlag:'🇨🇮', awayTeam:'Equador',          awayFlag:'🇪🇨', date:'2026-06-14T20:00:00', round:'groups_1', group:'E' },
  // 2ª Rodada
  { homeTeam:'Alemanha',        homeFlag:'🇩🇪', awayTeam:'Costa do Marfim', awayFlag:'🇨🇮', date:'2026-06-20T17:00:00', round:'groups_2', group:'E' },
  { homeTeam:'Equador',         homeFlag:'🇪🇨', awayTeam:'Curaçao',          awayFlag:'🇨🇼', date:'2026-06-20T21:00:00', round:'groups_2', group:'E' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Equador',         homeFlag:'🇪🇨', awayTeam:'Alemanha',         awayFlag:'🇩🇪', date:'2026-06-25T17:00:00', round:'groups_3', group:'E' },
  { homeTeam:'Curaçao',         homeFlag:'🇨🇼', awayTeam:'Costa do Marfim', awayFlag:'🇨🇮', date:'2026-06-25T17:00:00', round:'groups_3', group:'E' },

  // ==================== GRUPO F ====================
  // Holanda 🇳🇱 | Suécia 🇸🇪 | Tunísia 🇹🇳 | Japão 🇯🇵

  // 1ª Rodada
  { homeTeam:'Holanda', homeFlag:'🇳🇱', awayTeam:'Japão',  awayFlag:'🇯🇵', date:'2026-06-14T17:00:00', round:'groups_1', group:'F' },
  { homeTeam:'Suécia',  homeFlag:'🇸🇪', awayTeam:'Tunísia', awayFlag:'🇹🇳', date:'2026-06-14T23:00:00', round:'groups_1', group:'F' },
  // 2ª Rodada
  { homeTeam:'Holanda', homeFlag:'🇳🇱', awayTeam:'Suécia',  awayFlag:'🇸🇪', date:'2026-06-20T14:00:00', round:'groups_2', group:'F' },
  { homeTeam:'Tunísia', homeFlag:'🇹🇳', awayTeam:'Japão',   awayFlag:'🇯🇵', date:'2026-06-21T01:00:00', round:'groups_2', group:'F' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Japão',   homeFlag:'🇯🇵', awayTeam:'Suécia',  awayFlag:'🇸🇪', date:'2026-06-25T20:00:00', round:'groups_3', group:'F' },
  { homeTeam:'Tunísia', homeFlag:'🇹🇳', awayTeam:'Holanda', awayFlag:'🇳🇱', date:'2026-06-25T20:00:00', round:'groups_3', group:'F' },

  // ==================== GRUPO G ====================
  // Bélgica 🇧🇪 | Egito 🇪🇬 | Irã 🇮🇷 | Nova Zelândia 🇳🇿

  // 1ª Rodada
  { homeTeam:'Bélgica',       homeFlag:'🇧🇪', awayTeam:'Egito',         awayFlag:'🇪🇬', date:'2026-06-15T16:00:00', round:'groups_1', group:'G' },
  { homeTeam:'Irã',           homeFlag:'🇮🇷', awayTeam:'Nova Zelândia', awayFlag:'🇳🇿', date:'2026-06-15T22:00:00', round:'groups_1', group:'G' },
  // 2ª Rodada
  { homeTeam:'Bélgica',       homeFlag:'🇧🇪', awayTeam:'Irã',           awayFlag:'🇮🇷', date:'2026-06-21T16:00:00', round:'groups_2', group:'G' },
  { homeTeam:'Nova Zelândia', homeFlag:'🇳🇿', awayTeam:'Egito',         awayFlag:'🇪🇬', date:'2026-06-21T22:00:00', round:'groups_2', group:'G' },
  // 3ª Rodada (simultâneos — meia-noite de 26 para 27/06)
  { homeTeam:'Egito',         homeFlag:'🇪🇬', awayTeam:'Irã',           awayFlag:'🇮🇷', date:'2026-06-27T00:00:00', round:'groups_3', group:'G' },
  { homeTeam:'Nova Zelândia', homeFlag:'🇳🇿', awayTeam:'Bélgica',       awayFlag:'🇧🇪', date:'2026-06-27T00:00:00', round:'groups_3', group:'G' },

  // ==================== GRUPO H ====================
  // Espanha 🇪🇸 | Arábia Saudita 🇸🇦 | Uruguai 🇺🇾 | Cabo Verde 🇨🇻

  // 1ª Rodada
  { homeTeam:'Espanha',        homeFlag:'🇪🇸', awayTeam:'Cabo Verde',   awayFlag:'🇨🇻', date:'2026-06-15T13:00:00', round:'groups_1', group:'H' },
  { homeTeam:'Arábia Saudita', homeFlag:'🇸🇦', awayTeam:'Uruguai',      awayFlag:'🇺🇾', date:'2026-06-15T19:00:00', round:'groups_1', group:'H' },
  // 2ª Rodada
  { homeTeam:'Espanha',        homeFlag:'🇪🇸', awayTeam:'Arábia Saudita', awayFlag:'🇸🇦', date:'2026-06-21T13:00:00', round:'groups_2', group:'H' },
  { homeTeam:'Uruguai',        homeFlag:'🇺🇾', awayTeam:'Cabo Verde',     awayFlag:'🇨🇻', date:'2026-06-21T19:00:00', round:'groups_2', group:'H' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Cabo Verde',     homeFlag:'🇨🇻', awayTeam:'Arábia Saudita', awayFlag:'🇸🇦', date:'2026-06-26T21:00:00', round:'groups_3', group:'H' },
  { homeTeam:'Uruguai',        homeFlag:'🇺🇾', awayTeam:'Espanha',        awayFlag:'🇪🇸', date:'2026-06-26T21:00:00', round:'groups_3', group:'H' },

  // ==================== GRUPO I ====================
  // França 🇫🇷 | Senegal 🇸🇳 | Noruega 🇳🇴 | Iraque 🇮🇶

  // 1ª Rodada
  { homeTeam:'França',  homeFlag:'🇫🇷', awayTeam:'Senegal', awayFlag:'🇸🇳', date:'2026-06-16T16:00:00', round:'groups_1', group:'I' },
  { homeTeam:'Iraque',  homeFlag:'🇮🇶', awayTeam:'Noruega', awayFlag:'🇳🇴', date:'2026-06-16T19:00:00', round:'groups_1', group:'I' },
  // 2ª Rodada
  { homeTeam:'França',  homeFlag:'🇫🇷', awayTeam:'Iraque',  awayFlag:'🇮🇶', date:'2026-06-22T18:00:00', round:'groups_2', group:'I' },
  { homeTeam:'Noruega', homeFlag:'🇳🇴', awayTeam:'Senegal', awayFlag:'🇸🇳', date:'2026-06-22T21:00:00', round:'groups_2', group:'I' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Noruega', homeFlag:'🇳🇴', awayTeam:'França',  awayFlag:'🇫🇷', date:'2026-06-26T16:00:00', round:'groups_3', group:'I' },
  { homeTeam:'Senegal', homeFlag:'🇸🇳', awayTeam:'Iraque',  awayFlag:'🇮🇶', date:'2026-06-26T16:00:00', round:'groups_3', group:'I' },

  // ==================== GRUPO J ====================
  // Argentina 🇦🇷 | Áustria 🇦🇹 | Argélia 🇩🇿 | Jordânia 🇯🇴

  // 1ª Rodada
  { homeTeam:'Argentina', homeFlag:'🇦🇷', awayTeam:'Argélia',  awayFlag:'🇩🇿', date:'2026-06-16T22:00:00', round:'groups_1', group:'J' },
  { homeTeam:'Áustria',   homeFlag:'🇦🇹', awayTeam:'Jordânia', awayFlag:'🇯🇴', date:'2026-06-17T01:00:00', round:'groups_1', group:'J' },
  // 2ª Rodada
  { homeTeam:'Argentina', homeFlag:'🇦🇷', awayTeam:'Áustria',  awayFlag:'🇦🇹', date:'2026-06-22T14:00:00', round:'groups_2', group:'J' },
  { homeTeam:'Jordânia',  homeFlag:'🇯🇴', awayTeam:'Argélia',  awayFlag:'🇩🇿', date:'2026-06-23T00:00:00', round:'groups_2', group:'J' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Argélia',   homeFlag:'🇩🇿', awayTeam:'Áustria',  awayFlag:'🇦🇹', date:'2026-06-27T23:00:00', round:'groups_3', group:'J' },
  { homeTeam:'Jordânia',  homeFlag:'🇯🇴', awayTeam:'Argentina', awayFlag:'🇦🇷', date:'2026-06-27T23:00:00', round:'groups_3', group:'J' },

  // ==================== GRUPO K ====================
  // Portugal 🇵🇹 | Colômbia 🇨🇴 | Uzbequistão 🇺🇿 | Rep. D. Congo 🇨🇩

  // 1ª Rodada
  { homeTeam:'Portugal',    homeFlag:'🇵🇹', awayTeam:'Rep. D. Congo', awayFlag:'🇨🇩', date:'2026-06-17T14:00:00', round:'groups_1', group:'K' },
  { homeTeam:'Uzbequistão', homeFlag:'🇺🇿', awayTeam:'Colômbia',      awayFlag:'🇨🇴', date:'2026-06-17T23:00:00', round:'groups_1', group:'K' },
  // 2ª Rodada
  { homeTeam:'Portugal',    homeFlag:'🇵🇹', awayTeam:'Uzbequistão',   awayFlag:'🇺🇿', date:'2026-06-23T14:00:00', round:'groups_2', group:'K' },
  { homeTeam:'Colômbia',    homeFlag:'🇨🇴', awayTeam:'Rep. D. Congo', awayFlag:'🇨🇩', date:'2026-06-23T23:00:00', round:'groups_2', group:'K' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Colômbia',    homeFlag:'🇨🇴', awayTeam:'Portugal',      awayFlag:'🇵🇹', date:'2026-06-27T20:30:00', round:'groups_3', group:'K' },
  { homeTeam:'Rep. D. Congo', homeFlag:'🇨🇩', awayTeam:'Uzbequistão', awayFlag:'🇺🇿', date:'2026-06-27T20:30:00', round:'groups_3', group:'K' },

  // ==================== GRUPO L ====================
  // Inglaterra 🏴󠁧󠁢󠁥󠁮󠁧󠁿 | Croácia 🇭🇷 | Gana 🇬🇭 | Panamá 🇵🇦

  // 1ª Rodada
  { homeTeam:'Inglaterra', homeFlag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', awayTeam:'Croácia', awayFlag:'🇭🇷', date:'2026-06-17T17:00:00', round:'groups_1', group:'L' },
  { homeTeam:'Gana',       homeFlag:'🇬🇭',       awayTeam:'Panamá',  awayFlag:'🇵🇦', date:'2026-06-17T20:00:00', round:'groups_1', group:'L' },
  // 2ª Rodada
  { homeTeam:'Inglaterra', homeFlag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', awayTeam:'Gana',    awayFlag:'🇬🇭', date:'2026-06-23T17:00:00', round:'groups_2', group:'L' },
  { homeTeam:'Panamá',     homeFlag:'🇵🇦',       awayTeam:'Croácia', awayFlag:'🇭🇷', date:'2026-06-23T20:00:00', round:'groups_2', group:'L' },
  // 3ª Rodada (simultâneos)
  { homeTeam:'Panamá',     homeFlag:'🇵🇦',       awayTeam:'Inglaterra', awayFlag:'🏴󠁧󠁢󠁥󠁮󠁧󠁿', date:'2026-06-27T18:00:00', round:'groups_3', group:'L' },
  { homeTeam:'Croácia',    homeFlag:'🇭🇷',       awayTeam:'Gana',       awayFlag:'🇬🇭',       date:'2026-06-27T18:00:00', round:'groups_3', group:'L' },

];
