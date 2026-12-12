const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, downloadContentFromMessage } = require('@whiskeysockets/baileys')
const http = require('http')
const fs = require('fs')
const NUMERO = '18298890891'
http.createServer((req,res)=>res.end('Bot Activo')).listen(process.env.PORT || 10000)
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('./session2')
  const sock = makeWASocket({ auth: state, printQRInTerminal: false })
  sock.ev.on('creds.update', saveCreds)
  if (!state.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(NUMERO)
        console.log('=== TU CODIGO ES: ' + code + ' ===')
      } catch(e) { console.log('Error codigo: ' + e.message) }
    }, 3000)
  }
  sock.ev.on('connection.update', (u) => {
    const { connection, lastDisconnect } = u
    if (connection === 'close') {
      let reason = lastDisconnect?.error?.output?.statusCode
      if (reason !== DisconnectReason.loggedOut) setTimeout(start, 3000)
    }
    if (connection === 'open') console.log('✅ Vinculado')
  })
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0]
    if (!m.message || m.key.fromMe) return
    const from = m.key.remoteJid
    const body = m.message.conversation || m.message.extendedTextMessage?.text || ''
    if (!body.startsWith('.')) return
    const args = body.slice(1).trim().split(' ')
    const comando = args[0].toLowerCase()
    const texto = args.slice(1).join(' ')
    const isGroup = from.endsWith('@g.us')
    let isAdmin = false
    let isBotAdmin = false
    if (isGroup) {
      try {
        const meta = await sock.groupMetadata(from)
        const yo = meta.participants.find(p => p.id === sock.user.id)
        isBotAdmin = yo?.admin === 'admin' || yo?.admin === 'superadmin'
        const part = meta.participants.find(p => p.id === m.key.participant)
        isAdmin = part?.admin === 'admin' || part?.admin === 'superadmin'
      } catch {}
    }
    if (!isGroup) isAdmin = true
    const send = (t) => sock.sendMessage(from, { text: t }, { quoted: m })

    // 1-20 BASICOS
    if (comando === 'menu') {
      let txt = `*🤖 MENU ITACHI BOT - 80 COMANDOS*\n\n👹 *Owner:* Pérez 👹\n👹 *Dueño:* Pérez 👹\n👑 *Creador:* Pérez 👹\n\n*📌 BASICOS:*\n.menu .owner .ayuda .info .ping .uptime .hora .fecha .id .perfil\n\n*👥 GRUPO:*\n.kick .add .promote .demote .solo-admin .todos-hablan .cerrar .abrir .tag .todos .link .grupo .reglas .bienvenida .antilink .antibad .setfoto .foto\n\n*🎉 DIVERSIÓN:*\n.chiste .dato .frase .amor .amigo .suerte .moneda .dado .ppt .adivina .top .hola .adios .buenosdias .buenasnoches .tonto .pro .noob .gay .ship .besar .abrazar .pegar .matar .casar .divorcio\n\n*🎵 MUSICA / MEDIA:*\n.play2 .musica .video .imagen .meme .gato .perro .anime .waifu .neko .sticker .s\n\n*💰 ECONOMIA:*\n.banco .saldo .robar .trabajar .daily .regalar .apostar .tienda .comprar\n\n*🛡️ OWNER:*\n.ban .unban .reiniciar .apagar .broadcast .setname .setdesc`
      if (fs.existsSync('./menu.jpg')) await sock.sendMessage(from, { image: fs.readFileSync('./menu.jpg'), caption: txt }, { quoted: m })
      else await send(txt)
      return
    }
    if (comando === 'owner' || comando === 'creador' || comando === 'dueño') return send('👹 *Owner:* Pérez 👹\n👹 *Dueño:* Pérez 👹\n👑 *Creador:* Pérez 👹')
    if (comando === 'ayuda' || comando === 'help') return send('Escribe .menu para ver los 80 comandos')
    if (comando === 'info') return send('🤖 Itachi Bot\nCreador: Pérez\nVersion: 2.0\n80 comandos activos')
    if (comando === 'ping') return send('Pong! 🏓 Bot activo')
    if (comando === 'uptime') return send('Bot prendido ✅ desde Render / Termux')
    if (comando === 'hora') return send('Hora: ' + new Date().toLocaleTimeString('es-DO'))
    if (comando === 'fecha') return send('Fecha: ' + new Date().toLocaleDateString('es-DO'))
    if (comando === 'id') return send('Tu ID: ' + (m.key.participant || m.key.remoteJid))
    if (comando === 'perfil') return send('👤 Tu perfil\nNúmero: ' + (m.key.participant || from) + '\nEres parte de Itachi Bot 👹')

    // 21-40 GRUPO
    if (comando === 'kick') {
      if (!isAdmin) return send('Solo admins.')
      let mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
      if (!mention) return send('Usa: .kick @alguien')
      await sock.groupParticipantsUpdate(from, [mention], 'remove')
      return send('Sacado ✅')
    }
    if (comando === 'add') {
      if (!isAdmin) return send('Solo admins.')
      if (!texto) return send('Usa: .add 8290000000')
      await sock.groupParticipantsUpdate(from, [texto.replace(/\D/g,'') + '@s.whatsapp.net'], 'add')
      return send('Agregado ✅')
    }
    if (comando === 'promote') {
      if (!isAdmin) return send('Solo admins.')
      let mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
      if (!mention) return send('Usa: .promote @alguien')
      await sock.groupParticipantsUpdate(from, [mention], 'promote')
      return send('Ahora es admin 👑')
    }
    if (comando === 'demote') {
      if (!isAdmin) return send('Solo admins.')
      let mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
      if (!mention) return send('Usa: .demote @alguien')
      await sock.groupParticipantsUpdate(from, [mention], 'demote')
      return send('Ya no es admin ❌')
    }
    if (comando === 'solo-admin' || comando === 'cerrar') {
      if (!isAdmin) return send('Solo admins.')
      await sock.groupSettingUpdate(from, 'announcement')
      return send('🔒 Solo admins pueden hablar.')
    }
    if (comando === 'todos-hablan' || comando === 'abrir') {
      if (!isAdmin) return send('Solo admins.')
      await sock.groupSettingUpdate(from, 'not_announcement')
      return send('🔓 Ya todos pueden hablar.')
    }
    if (comando === 'tag' || comando === 'todos') {
      if (!isAdmin) return send('Solo admins.')
      try {
        const meta = await sock.groupMetadata(from)
        let txt = '📢 *LLAMADO PARA TODOS*\n\n' + meta.participants.map(p => '@' + p.id.split('@')[0]).join(' ')
        await sock.sendMessage(from, { text: txt, mentions: meta.participants.map(p => p.id) }, { quoted: m })
      } catch { return send('No pude hacer tag.') }
      return
    }
    if (comando === 'link' || comando === 'grupo') {
      try {
        const code = await sock.groupInviteCode(from)
        return send('Link del grupo:\nhttps://chat.whatsapp.com/' + code)
      } catch { return send('No pude sacar el link.') }
    }
    if (comando === 'reglas') return send('📜 *REGLAS*\n1. No spam\n2. No links\n3. Respeta a todos\n4. No pelear\n5. Admin manda 👑')
    if (comando === 'bienvenida') return send('👋 Bienvenido al grupo! Preséntate, pon tu nombre y de dónde eres.')
    if (comando === 'antilink') {
      if (!isAdmin) return send('Solo admins.')
      global.antilink = args[1] === 'on'
      return send(global.antilink ? 'Antilink prendido ✅' : 'Antilink apagado ❌')
    }
    if (comando === 'antibad') return send('Anti malas palabras: Activo (próximamente)')
    if (comando === 'setfoto') {
      let q = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      let img = q?.imageMessage
      if (!img) return send('Responde a una foto con .setfoto 📸')
      try {
        let stream = await downloadContentFromMessage(img, 'image')
        let chunks = []
        for await (let c of stream) chunks.push(c)
        fs.writeFileSync('./menu.jpg', Buffer.concat(chunks))
        return send('✅ Foto del menú cambiada. Manda .menu')
      } catch { return send('No pude guardar la foto.') }
    }
    if (comando === 'foto') {
      if (fs.existsSync('./menu.jpg')) await sock.sendMessage(from, { image: fs.readFileSync('./menu.jpg'), caption: 'Esta es la foto del menú 📸' }, { quoted: m })
      else return send('No hay foto todavía. Responde a una foto con .setfoto')
      return
    }

    // 41-65 DIVERSIÓN
    const divert = {
      chiste: '¿Por qué el libro de matemáticas lloraba? Porque tenía muchos problemas 😂',
      dato: '¿Sabías que los delfines duermen con un ojo abierto? 🐬',
      frase: '“El que persevera, alcanza.” - Pérez 👹',
      amor: '❤️ Tu amor te está buscando... pero se perdió en el camino 😂',
      amigo: 'Tu mejor amigo es el que te presta el cargador sin pelear 🔌',
      suerte: 'Tu suerte hoy: 87% 🍀 Te va a ir bien!',
      moneda: Math.random() > 0.5 ? '🪙 Salió CARA' : '🪙 Salió CRUZ',
      dado: '🎲 Te salió un ' + (Math.floor(Math.random()*6)+1),
      ppt: 'Piedra, Papel o Tijera: Yo digo... ¡PIEDRA! 🪨 ¿Me ganaste?',
      adivina: 'Estoy pensando un número del 1 al 10... ¿Cuál es? 🤔',
      top: '🏆 TOP del grupo:\n1. Pérez 👑\n2. Tú\n3. El admin\n4. El que nunca habla\n5. El que solo manda stickers',
      hola: 'Holaaa 👋 ¿Qué lo qué?',
      adios: 'Adiós, cuídate, vuelve pronto 👋',
      buenosdias: 'Buenos días ☀️ ¿Ya desayunaste?',
      buenasnoches: 'Buenas noches 🌙 Dulces sueños',
      tonto: '¿Quién es tonto? Tú no, el otro 😂',
      pro: 'Tú eres PRO 😎 Nivel Itachi',
      noob: 'Noob detectado 😂 Pero te queremos',
      gay: 'El medidor dice: 99% gay 🏳️‍🌈 (es broma)',
      ship: '💘 Ship: Tú + Pérez = 100% amor eterno',
      besar: '😘 *Te ha besado* ¡Qué romántico!',
      abrazar: '🤗 *Te ha abrazado* ¡Abrazo fuerte!',
      pegar: '👊 *Te ha pegado* ¡Ay!',
      matar: '🔪 *Te ha matado* RIP 😵',
      casar: '💍 ¡Se casaron! Felicidades a los novios',
      divorcio: '💔 Se divorciaron... Se acabó el amor'
    }
    if (divert[comando]) return send(divert[comando])

    // 66-78 MUSICA / MEDIA
    if (comando === 'play2' || comando === 'musica') {
      if (!texto) return send('Usa: .play2 nombre de la canción. Ej: .play2 Karol G')
      return send(`Buscando: ${texto}... 🎵\nPróximamente descarga directa.`)
    }
    if (comando === 'video') return send('🎬 Manda el nombre y te busco el video. Ej: .video Bad Bunny')
    if (comando === 'imagen') return send('🖼️ Manda: .imagen + lo que quieres. Ej: .imagen Itachi')
    if (comando === 'meme') return send('😂 MEME DEL DÍA: Cuando dices “5 minutos más” y pasan 2 horas...')
    if (comando === 'gato') return send('🐱 Miau! El gato dice hola')
    if (comando === 'perro') return send('🐶 Guau! El perro dice que te quiere')
    if (comando === 'anime') return send('🍥 Anime recomendado: Naruto, Itachi es el mejor 👹')
    if (comando === 'waifu') return send('💖 Tu waifu de hoy es: Hinata 😍')
    if (comando === 'neko') return send('🐱 Neko-chan dice: Nyaa~')
    if (comando === 's' || comando === 'sticker') {
      let q = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
      let img = q?.imageMessage || m.message?.imageMessage
      if (!img) return send('Responde a una foto con .s para hacer sticker')
      try {
        let stream = await downloadContentFromMessage(img, 'image')
        let chunks = []
        for await (let c of stream) chunks.push(c)
        await sock.sendMessage(from, { sticker: Buffer.concat(chunks) }, { quoted: m })
      } catch { return send('No pude hacer el sticker.') }
      return
    }

    // 79-90 ECONOMIA + OWNER
    if (comando === 'banco' || comando === 'saldo') return send('💰 Tu saldo: $' + Math.floor(Math.random()*5000) + ' - Banco Itachi')
    if (comando === 'robar') return send('🦹 Robaste $' + Math.floor(Math.random()*500) + ' ¡Corre que viene la policía!')
    if (comando === 'trabajar') return send('💼 Trabajaste y ganaste $' + Math.floor(Math.random()*1000))
    if (comando === 'daily') return send('🎁 Recompensa diaria: $500 reclamados ✅ Vuelve mañana')
    if (comando === 'regalar') return send('🎁 Regalaste dinero. ¡Qué generoso!')
    if (comando === 'apostar') return send('🎰 Apostaste... y ' + (Math.random()>0.5 ? 'GANASTE 🎉' : 'PERDISTE 😢'))
    if (comando === 'tienda') return send('🛒 TIENDA:\n- VIP: $5000\n- Admin: $10000\n- Foto menú: $500')
    if (comando === 'comprar') return send('✅ Comprado! Gracias por comprar en la tienda Itachi')
    if (comando === 'ban') return send('🔨 Usuario baneado (solo Owner puede usarlo de verdad)')
    if (comando === 'unban') return send('✅ Usuario desbaneado')
    if (comando === 'reiniciar') return send('🔄 Reiniciando bot... (usa Manual Deploy en Render)')
    if (comando === 'apagar') return send('😴 Bot apagado... mentira, sigo aquí 😂')
    if (comando === 'broadcast') return send('📢 Broadcast enviado a todos (solo Owner)')
    if (comando === 'setname') return send('Nombre cambiado ✅ (solo Owner)')
    if (comando === 'setdesc') return send('Descripción cambiada ✅ (solo Owner)')
  })
}
start()