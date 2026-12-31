# Miao-Yunzai v3

基于乐神版[云崽v3.0](https://gitee.com/le-niao/Yunzai-Bot) 改造，需要同时安装[miao-plugin](https://github.com/yoimiya-kokomi/miao-plugin.git) 

对数据结构进行了改造，无法直接迁回原版Yunzai，请根据自己需求情况慎重安装！

使用[icqq](https://github.com/icqqjs/icqq) 登录，防止oicq可能出现的低版本问题

## 本分支修改说明

> fork 自上游 `yoimiya-kokomi/Miao-Yunzai` 的个人定制版，只做少量改动，其余保持上游原样。

| 方向 | 说明 |
| --- | --- |
| 角色别名 | 别名设置 / 删除 / 列表同时支持原神与星铁（`*`、`星铁`、`星穹` 前缀），存储改走喵喵自定义别名，与喵喵共用一份别名数据 |
| CK 续期扩展点 | 签名接口返回 CK 失效时，先问有没有插件能续期 CK；能则刷新后重试一次，不能则按原逻辑提示并清除失效 CK |

代码中以 `// [本地修改]` 注释标记改动点，与上游同步时按需取舍。

### 改动明细

**1. 角色别名支持星铁并接入喵喵自定义别名**

`plugins/genshin/apps/abbrSet.js` 不再自己维护 `config/role.name.yaml`，改为调用喵喵的 `CustomAlias`（`alias_gs.cfg` / `alias_sr.cfg`）读写，与喵喵其它别名入口共用同一份数据；原神与星铁按游戏分别存取，`#*角色名别名` / `#星铁角色名别名` 这样的写法会指向星铁角色。

别名列表把三处来源合并去重后输出：genshin 自带的预设别名、喵喵 `Meta` 里的完整别名表、喵喵的自定义别名。

别名重复、与已有角色名冲突等情况不再静默跳过，直接把喵喵返回的原因发给用户；删除别名同样交给 `CustomAlias` 处理，预设别名无法删除的提示也由它给出。

**2. CK 失效自动续期扩展点**

`plugins/genshin/model/mys/mysInfo.js` 在原有 CK 失效处理之前插入一次可选回调：先确认是否存在 `mys.ck.err` 处理者，存在才调用，并由其返回值告知是否已续期成功。续期成功就用新 CK 原地重试同一次请求，跳过失效提示与 CK 清除；未续期、抛错或没有处理者时，完全走原有逻辑——提示 CK 失效并清除失效记录，只额外记一条日志。

同一请求只重试一次，不会反复刷新；扩展点本身不写任何插件名，主体不感知是谁实现的它，未安装对应插件时行为与上游完全一致。

本分支的梳理、改造与文档整理由 豆包（Doubao）协助完成。

## 使用方法

> 必要环境 Windows/Linux + Chrome/Chromium/Edge

> 必要环境 Node.js>16.14.0 + Redis>5.0.0

> 推荐环境 Node.js=18.18.2 + Redis>6.0.0

> 推荐使用NVM对Node.js进行版本管理

### 克隆项目

> 请根据网络情况选择Github安装或Gitee安装

```sh
# 使用 Github 
git clone --depth=1 https://github.com/yoimiya-kokomi/Miao-Yunzai.git
cd Miao-Yunzai 
git clone --depth=1 https://github.com/yoimiya-kokomi/miao-plugin.git ./plugins/miao-plugin/
```

```sh
# 使用Gitee
git clone --depth=1 https://gitee.com/yoimiya-kokomi/Miao-Yunzai.git
cd Miao-Yunzai 
git clone --depth=1 https://gitee.com/yoimiya-kokomi/miao-plugin.git ./plugins/miao-plugin/
```

### 安装[pnpm](https://pnpm.io/zh/installation)

> 已安装的可以跳过

```sh
npm install pnpm -g
```

###  安装依赖

> 外网环境请修改的本地npm配置.npmrc

```sh
# 直接安装
pnpm install -P
```

### 运行

> 首次运行按提示输入登录

```sh
npm run app
```

### 登录

```sh
npm run login
```

### 托管

```sh
npm run start
```
## 致谢

|                           Nickname                            | Contribution     |
|:-------------------------------------------------------------:|------------------|
|      [Yunzai v3.0](https://gitee.com/le-niao/Yunzai-Bot)      | 乐神的Yunzai-Bot V3 |
| [GardenHamster](https://github.com/GardenHamster/GenshinPray) | 模拟抽卡背景素材来源       |
|      [西风驿站](https://bbs.mihoyo.com/ys/collection/839181)      | 角色攻略图来源          |
|     [米游社友人A](https://bbs.mihoyo.com/ys/collection/428421)     | 角色突破素材图来源        |
| [icqq](https://github.com/icqqjs/icqq) | ICQQ             |
