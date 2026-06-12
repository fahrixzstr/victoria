/**
 * ═══════════════════════════════════════════════════════════════
 * 🏠 CASE VICTORIA
 * Case Handler System
 * ═══════════════════════════════════════════════════════════════
 */

const { performance } = require('perf_hooks')
const { getDatabase } = require('../src/lib/database')
const { getCommandsByCategory, getCategories, pluginStore } = require('../src/lib/plugins')
const config = require('../config')

function toSmallCaps(text) {
    const smallCapsMap = {
        'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ',
        'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
        's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ'
    }
    return text.toLowerCase().split('').map(c => smallCapsMap[c] || c).join('')
}

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

const CATEGORY_EMOJIS = {
    owner: '👑', main: '🏠', utility: '🔧', fun: '🎮', group: '👥',
    download: '📥', search: '🔍', tools: '🛠️', sticker: '🖼️',
    ai: '🤖', game: '🎯', media: '🎬', info: 'ℹ️', religi: '☪️',
    panel: '🖥️', user: '📊', linode: '☁️', random: '🎲', canvas: '🎨', vps: '🌊',
    store: '🏪', premium: '💎', convert: '🔄', economy: '💰'
}

/**
 * Handle all case commands
 */
async function handleCommand(m, sock) {
    try {
        if (!m.isCommand) return { handled: false }
        
        const command = m.command?.toLowerCase()
        if (!command) return { handled: false }
        
        const db = getDatabase()
        
        // Route to specific handler
        switch (command) {
            // ===== PING =====
            case "cping":
            case "cspeed":
            case "clatency":
                return await handlePing(m, sock)
            
            // ===== CASE LIST =====
            case "lcase":
            case "caselist":
            case "allcase":
            case "listallcase":
                return await handleCaseList(m, sock)
            
            // ===== PLUGIN LIST =====
            case "lplugin":
            case "pluginlist":
            case "allplugin":
            case "listallplugin":
                return await handlePluginList(m, sock)
            
            // ===== VICTORIA STATUS =====
            case "stats":
            case "botstats":
            case "status":
                return await handleStats(m, sock)
            
            // ===== VERSION =====
            case "version":
            case "versikeun":
            case "v":
                return await handleVersion(m, sock)
            
            default:
                return { handled: false }
        }
        
    } catch (error) {
        console.error('[CaseHandler] Error:', error)
        try {
            await m.reply(`❌ *Error*\n\n> ${error.message}`)
        } catch {}
        return { handled: true, error: error.message }
    }
}

/**
 * Handle Ping Command
 */
async function handlePing(m, sock) {
    try {
        if (config.features?.autoTyping) {
            await sock.sendPresenceUpdate("composing", m.chat)
        }
        
        const start = performance.now()
        await m.react('⏳')
        
        // Calculate latency
        const msgTimestamp = m.messageTimestamp ? (m.messageTimestamp * 1000) : Date.now()
        const latency = Math.max(1, Date.now() - msgTimestamp)
        const processTime = (performance.now() - start).toFixed(2)
        
        // Determine status
        let pingStatus = '🟢 Excellent'
        if (latency > 100 && latency <= 300) pingStatus = '🟡 Good'
        else if (latency > 300 && latency <= 500) pingStatus = '🟠 Fair'
        else if (latency > 500) pingStatus = '🔴 Poor'
        
        const text = `⚡ *VICTORIA PING*\n\n` +
            `╭───┬─────────────\n` +
            `│ 📊 │ Status\n` +
            `├───┼─────────────\n` +
            `│ ⚡ │ Latency: ${latency}ms\n` +
            `│ ⚙️ │ Process: ${processTime}ms\n` +
            `│ 📶 │ ${pingStatus}\n` +
            `╰───┴─────────────`
        
        await m.reply(text)
        await m.react('✅')
        
        if (config.features?.autoTyping) {
            await sock.sendPresenceUpdate("paused", m.chat)
        }
        
        return { handled: true }
        
    } catch (error) {
        console.error('[CPing] Error:', error)
        await m.react('❌')
        await m.reply(`❌ *Gagal*\n\n> ${error.message}`)
        return { handled: true }
    }
}

/**
 * Handle Case List Command
 */
async function handleCaseList(m, sock) {
    try {
        if (config.features?.autoTyping) {
            await sock.sendPresenceUpdate("composing", m.chat)
        }
        
        await m.react('🔍')
        
        // Get all cases from this handler
        const cases = getCaseCommands()
        
        let totalCases = 0
        for (const cat in cases) {
            totalCases += cases[cat].length
        }
        
        const prefix = m.prefix || '.'
        
        let text = `╔══════════════════╗\n`
        text += `  📦 *${toSmallCaps('CASE LIST')}*\n`
        text += `╚══════════════════╝\n\n`
        text += `╭───┬─────────────\n`
        text += `│ 📊 │ Total: ${totalCases} cases\n`
        text += `│ 📂 │ Kategori: ${Object.keys(cases).length}\n`
        text += `╰───┴─────────────\n\n`
        
        for (const category in cases) {
            const commands = cases[category]
            const emoji = CATEGORY_EMOJIS[category] || '📌'
            const categoryName = toSmallCaps(category)
            
            text += `╭───┬${emoji} ${categoryName}\n`
            commands.forEach((cmd, i) => {
                const aliases = getCaseAliases()[cmd] || []
                const aliasText = aliases.length > 0 ? ` (${aliases.slice(0, 2).join(', ')})` : ''
                text += `│ ${String(i + 1).padStart(2, ' ')}. ${prefix}${cmd}${aliasText}\n`
            })
            text += `╰───┴────────────────\n\n`
        }
        
        text += `*──────────────────*\n`
        text += `💡 Gunakan \`.listallplugin\` untuk melihat plugin`
        
        await sock.sendMessage(m.chat, {
            text,
            contextInfo: {
                forwardingScore: 9999,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '12000@newsletter',
                    newsletterName: 'Victoria Case System',
                    serverMessageId: 127
                }
            }
        }, { quoted: m })
        
        await m.react('✅')
        
        if (config.features?.autoTyping) {
            await sock.sendPresenceUpdate("paused", m.chat)
        }
        
        return { handled: true }
        
    } catch (error) {
        console.error('[ListAllCase] Error:', error)
        await m.react('❌')
        await m.reply(`❌ *Gagal*\n\n> ${error.message}`)
        return { handled: true }
    }
}

/**
 * Handle Plugin List Command
 */
async function handlePluginList(m, sock) {
    try {
        if (config.features?.autoTyping) {
            await sock.sendPresenceUpdate("composing", m.chat)
        }
        
        await m.react('🔍')
        
        const categories = getCategories()
        const commandsByCategory = getCommandsByCategory()
        
        let totalPlugins = 0
        for (const category of categories) {
            totalPlugins += (commandsByCategory[category] || []).length
        }
        
        if (totalPlugins === 0) {
            await m.reply('⚠️ *Belum ada plugin yang dimuat*')
            return { handled: true }
        }
        
        const prefix = m.prefix || '.'
        
        let text = `╔══════════════════╗\n`
        text += `  🔌 *${toSmallCaps('PLUGIN LIST')}*\n`
        text += `╚══════════════════╝\n\n`
        text += `╭───┬─────────────\n`
        text += `│ 📊 │ Total: ${totalPlugins} plugins\n`
        text += `│ 📂 │ Kategori: ${categories.length}\n`
        text += `╰───┴─────────────\n\n`
        
        for (const category of categories.sort()) {
            const commands = commandsByCategory[category] || []
            if (commands.length === 0) continue
            
            const emoji = CATEGORY_EMOJIS[category] || '📌'
            const categoryName = toSmallCaps(category)
            
            text += `╭───┬${emoji} ${categoryName}\n`
            
            commands.sort().forEach((cmd, i) => {
                const plugin = pluginStore.commands.get(cmd)
                if (plugin && plugin.config) {
                    const aliases = plugin.config.alias || []
                    const aliasText = aliases.length > 0 ? ` (${aliases.slice(0, 2).join(', ')})` : ''
                    text += `│ ${String(i + 1).padStart(2, ' ')}. ${prefix}${cmd}${aliasText}\n`
                }
            })
            
            text += `╰───┴────────────────\n\n`
        }
        
        text += `*──────────────────*\n`
        text += `💡 Gunakan \`.listallcase\` untuk melihat case`
        
        await sock.sendMessage(m.chat, {
            text,
            contextInfo: {
                forwardingScore: 9999,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '12000@newsletter',
                    newsletterName: 'Victoria Plugin System',
                    serverMessageId: 127
                }
            }
        }, { quoted: m })
        
        await m.react('✅')
        
        if (config.features?.autoTyping) {
            await sock.sendPresenceUpdate("paused", m.chat)
        }
        
        return { handled: true }
        
    } catch (error) {
        console.error('[ListAllPlugin] Error:', error)
        await m.react('❌')
        await m.reply(`❌ *Gagal*\n\n> ${error.message}`)
        return { handled: true }
    }
}

/**
 * Handle Stats Command
 */
async function handleStats(m, sock) {
    try {
        const db = getDatabase()
        const users = db.getAllUsers()
        const groups = db.getAllGroups()
        
        const userCount = Object.keys(users).length
        const groupCount = Object.keys(groups).length
        const categories = getCategories()
        const commandsByCategory = getCommandsByCategory()
        
        let totalPlugins = 0
        for (const category of categories) {
            totalPlugins += (commandsByCategory[category] || []).length
        }
        
        const uptime = Date.now() - (global.bot?.startTime || Date.now())
        const uptimeText = formatUptime(uptime)
        
        const memory = process.memoryUsage()
        const heapUsed = (memory.heapUsed / 1024 / 1024).toFixed(1)
        
        const text = `📊 *VICTORIA STATS*

╭───┬─────────────
│ 🤖 │ Victoria-AI
├───┼─────────────
│ 👥 │ Users: ${userCount}
│ 👥 │ Groups: ${groupCount}
│ 🔌 │ Plugins: ${totalPlugins}
│ ⏱️ │ Uptime: ${uptimeText}
│ 💾 │ RAM: ${heapUsed}MB
│ 📦 │ Version: ${config.bot?.version || '2.0.0'}
╰───┴─────────────`

        await m.reply(text)
        await m.react('📊')
        
        return { handled: true }
        
    } catch (error) {
        console.error('[Stats] Error:', error)
        await m.react('❌')
        await m.reply(`❌ *Gagal*\n\n> ${error.message}`)
        return { handled: true }
    }
}

/**
 * Handle Version Command
 */
async function handleVersion(m, sock) {
    const text = `📦 *VICTORIA VERSION*

╭───┬─────────────
│ 🤖 │ Victoria-AI
│ 📦 │ v${config.bot?.version || '2.0.0'}
│ 👨‍💻 │ ${config.bot?.author || 'Fahri Andrian Saputra'}
╰───┴─────────────

💡 *Fitur:*
- Modular Plugin System
- AI Chat Integration
- Store System
- RPG System
- Group Management`

    await m.reply(text)
    await m.react('📦')
    
    return { handled: true }
}

/**
 * Format Uptime
 */
function formatUptime(ms) {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)
    
    if (days > 0) return `${days}d ${hours % 24}h`
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`
    return `${seconds}s`
}

/**
 * Get Case Commands
 */
function getCaseCommands() {
    return {
        info: ['cping', 'listallcase', 'listallplugin', 'stats', 'version']
    }
}

/**
 * Get Case Aliases
 */
function getCaseAliases() {
    return {
        'cping': ['cspeed', 'clatency'],
        'listallcase': ['lcase', 'caselist', 'allcase'],
        'listallplugin': ['lplugin', 'pluginlist', 'allplugin'],
        'stats': ['botstats', 'status'],
        'version': ['versikeun', 'v']
    }
}

/**
 * Get Case Count
 */
function getCaseCount() {
    const cases = getCaseCommands()
    let total = 0
    for (const category in cases) {
        total += cases[category].length
    }
    return total
}

/**
 * Get Case Categories
 */
function getCaseCategories() {
    return Object.keys(getCaseCommands())
}

/**
 * Get Cases By Category
 */
function getCasesByCategory() {
    return getCaseCommands()
}

/**
 * Module Exports
 */
module.exports = {
    handleCommand,
    getCaseCommands,
    getCaseAliases,
    getCaseCount,
    getCaseCategories,
    getCasesByCategory
}