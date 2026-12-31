import plugin from "../../../lib/plugins/plugin.js"
import common from "../../../lib/common/common.js"
import gsCfg from "../model/gsCfg.js"
import lodash from "lodash"
import { Meta } from "#miao"
import CustomAlias from "../../miao-plugin/models/alias/CustomAlias.js"

export class abbrSet extends plugin {
  constructor(e) {
    super({
      name: "别名设置",
      dsc: "角色别名设置",
      event: "message",
      priority: 600,
      rule: [
        {
          reg: "^#(星铁)?(设置|配置)(.*)(别名|昵称)$",
          fnc: "abbr",
        },
        {
          reg: "^#(星铁)?删除(别名|昵称)(.*)$",
          fnc: "delAbbr",
        },
        {
          reg: "^#(星铁)?(.*)(别名|昵称)$",
          fnc: "abbrList",
        },
      ],
    })
  }

  getGame() {
    return this.e.isSr ? "sr" : "gs"
  }

  /**
   * 解析角色，并限定在本指令对应的游戏内（#" 只认原神，* / #星铁 只认星铁）
   */
  getRole(filter) {
    let game = this.getGame()
    let role = gsCfg.getRole(this.e.msg, filter, game === "sr")
    if (!role || role.game !== game) return false
    return role
  }

  async abbr() {
    if (!(await this.checkAuth())) return
    let game = this.getGame()
    let role = this.getRole("#|星铁|设置|配置|别名|昵称")
    if (!role) return false

    this.e.abbrGame = game
    this.e.abbrName = role.name
    this.setContext("setAbbr")

    await this.reply(`请发送${role.alias}别名，多个用空格隔开`)
  }

  async checkAuth() {
    if (!this.e.isGroup && !this.e.isMaster) {
      await this.reply("禁止私聊设置角色别名")
      return false
    }

    let abbrSetAuth = gsCfg.getConfig("mys", "set").abbrSetAuth
    /** 所有人都允许 */
    if (abbrSetAuth === 0) return true
    /** 主人默认允许 */
    if (this.e.isMaster) return true
    /** 管理员 */
    if (abbrSetAuth == 1) {
      if (!this.e.bot.gml.has(this.e.group_id)) {
        return false
      }
      if (!this.e.bot.gml.get(this.e.group_id).get(this.e.user_id)) {
        return false
      }
      if (!this.e.member.is_admin) {
        this.e.reply("暂无权限，只有管理员才能操作")
        return false
      }
    }

    return true
  }

  async setAbbr() {
    if (!this.e.msg || this.e.at || this.e.img) {
      await this.reply("设置错误：请发送正确内容")
      return
    }

    let ctx = this.getContext("setAbbr")
    this.finish("setAbbr")
    if (!ctx) return

    await CustomAlias.init()

    let ret = []
    let lastMsg = ""
    for (let name of this.e.msg.split(" ")) {
      name = name.replace(/#|\*|星铁|星穹|设置|配置|别名|昵称/g, "").trim()
      if (!name) continue
      let res = await CustomAlias.setAlias(ctx.abbrGame, ctx.abbrName, name)
      if (res.ok) {
        ret.push(name)
      } else {
        lastMsg = res.msg
      }
    }

    if (ret.length <= 0) {
      await this.reply(lastMsg || "设置失败：别名错误或已存在")
      return
    }

    await this.reply(`设置别名成功：${ret.join("、")}`)
  }

  async delAbbr() {
    let game = this.getGame()
    let role = this.getRole("#|\\*|星铁|星穹|删除|别名|昵称")
    if (!role) return false

    await CustomAlias.init()
    let res = await CustomAlias.delAlias(game, role.alias)
    if (!res.ok) {
      await this.reply(res.msg)
      return true
    }

    await this.reply(`删除${role.name}别名成功：${role.alias}`)
  }

  async abbrList() {
    let game = this.getGame()
    let role = this.getRole("#|\\*|星铁|星穹|别名|昵称")
    if (!role) return false

    await CustomAlias.init()

    // 预设别名：genshin 自带的 defSet + miao 的完整别名表（含自定义别名，CustomAlias 已注入 Meta）
    let preset = gsCfg.getdefSet("role", game === "sr" ? "sr_name" : "name")[role.roleId] || []
    let metaAlias = []
    try {
      let meta = Meta.create(game, "char")
      metaAlias = Object.entries(meta.alias || {})
        .filter(([, id]) => String(id) === String(role.roleId))
        .map(([alias]) => alias)
    } catch (error) {
      metaAlias = []
    }

    // 自定义别名（miao-plugin/config/alias_gs.cfg 与 alias_sr.cfg）
    let custom = []
    for (let line of CustomAlias.getList(game).lines) {
      let entry = CustomAlias.parseLine(line)
      if (!entry) continue
      let char = gsCfg.getRole(entry.name, "#|\\*", game === "sr")
      if (!char || String(char.roleId) !== String(role.roleId)) continue
      custom.push(...entry.aliases)
    }

    let list = lodash.uniq([...preset, ...metaAlias, ...custom])
    if (list.length === 0) {
      await this.e.reply(`${role.name}暂无别名`)
      return
    }

    let msg = list.map((v, i) => `${i + 1}.${v}`)

    msg = await common.makeForwardMsg(
      this.e,
      [msg.join("\n")],
      `${role.name}别名，${list.length}个`,
    )

    await this.e.reply(msg)
  }
}
