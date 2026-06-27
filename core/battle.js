// battle.js - 回合制战斗系统
var Game = require('./game');
var Utils = require('../utils/utils');

var Battle = {
  inBattle: false,
  enemies: [],
  turn: 0,
  battleMonsterIdx: null,   // 本场战斗对应的格子怪物索引
  log: [],
  playerBuffs: [],
  enemyBuffs: [],
  result: null,
  onEnd: null,
  autoBattle: false,
  battleSpeed: 1,  // 1=常速, 2=加速

  // 开始战斗
  start: function(monsterIds, battleMonsterIdx) {
    this.battleMonsterIdx = battleMonsterIdx !== undefined ? battleMonsterIdx : null;
    var D = Game.data;
    this.enemies = [];
    for (var i = 0; i < monsterIds.length; i++) {
      var m = D.monsters[monsterIds[i]];
      if (m) {
        var level = m.minLevel || 1;
        var maxL = m.maxLevel || level;
        var actualLevel = Utils.randInt(level, maxL);
        var hpMul = 1 + (actualLevel - 1) * 0.15;
        var atkMul = 1 + (actualLevel - 1) * 0.12;
        var defMul = 1 + (actualLevel - 1) * 0.10;
        
        this.enemies.push({
          id: m.id,
          name: m.name + ' Lv.' + actualLevel,
          hp: Math.floor(m.hp * hpMul),
          maxHp: Math.floor(m.hp * hpMul),
          atk: Math.floor(m.atk * atkMul),
          def: Math.floor(m.def * defMul),
          spd: m.spd,
          skills: m.skills || [],
          drops: m.drops || [],
          exp: Math.floor(m.exp * (1 + (actualLevel - 1) * 0.1)),
          spirit: Math.floor(m.spirit * (1 + (actualLevel - 1) * 0.1)),
          alive: true,
          buffs: []
        });
      }
    }
    
    this.inBattle = true;
    this.turn = 0;
    this.log = ['战斗开始！遭遇了' + this.enemies.length + '个敌人'];
    this.playerBuffs = Utils.deepClone(Game.player.buffs || []);
    this.enemyBuffs = [];
    this.result = null;
    this.autoBattle = false;
    this._lastAutoTick = 0;
    
    // 应用战斗buff
    this.applyBattleBuffs();
    
    // 判断先手
    var playerSpd = Game.player.spd;
    var enemySpd = this.enemies[0] ? this.enemies[0].spd : 10;
    if (playerSpd >= enemySpd) {
      this.log.push('你先手攻击！');
    } else {
      this.log.push('敌人先手！');
      this.enemyTurn();
    }
    
    return this.getState();
  },

  applyBattleBuffs: function() {
    var p = Game.player;
    for (var i = this.playerBuffs.length - 1; i >= 0; i--) {
      var buff = this.playerBuffs[i];
      if (buff.type === 'atk' && buff.battles !== undefined) {
        // atk buff applied in getEffectiveAtk
      }
      if (buff.type === 'def' && buff.battles !== undefined) {
        // def buff applied in getEffectiveDef
      }
    }
  },

  getEffectiveAtk: function() {
    var atk = Game.player.atk;
    for (var i = 0; i < this.playerBuffs.length; i++) {
      if (this.playerBuffs[i].type === 'atk') {
        atk = Math.floor(atk * this.playerBuffs[i].value);
      }
    }
    return atk;
  },

  getEffectiveDef: function() {
    var def = Game.player.def;
    for (var i = 0; i < this.playerBuffs.length; i++) {
      if (this.playerBuffs[i].type === 'def') {
        def = Math.floor(def * this.playerBuffs[i].value);
      }
    }
    return def;
  },

  // 玩家攻击
  playerAttack: function(skillId) {
    if (!this.inBattle || this.result) return this.getState();
    
    var D = Game.data;
    skillId = skillId || 'basic_strike';
    var skill = D.skills[skillId];
    if (!skill) skill = D.skills['basic_strike'];
    
    var p = Game.player;
    if (p.mp < (skill.mpCost || 0)) {
      this.log.push('灵气不足，使用普通攻击');
      skill = D.skills['basic_strike'];
    }
    
    p.mp -= (skill.mpCost || 0);
    
    // 找活着敌人
    var target = null;
    for (var i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].alive) { target = this.enemies[i]; break; }
    }
    if (!target) { this.endBattle('win'); return this.getState(); }
    
    // 计算伤害
    var atk = this.getEffectiveAtk();
    var baseDmg = atk * (skill.power || 1.0);
    var def = target.def;
    
    // 五行相克：金克木、木克土、土克水、水克火、火克金
    // 反过来则为被克，伤害×0.75
    var WUXING_BEATS = { metal: 'wood', wood: 'earth', earth: 'water', water: 'fire', fire: 'metal' };
    var elementBonus = 1.0;
    if (skill.element && target.element && WUXING_BEATS[skill.element]) {
      if (WUXING_BEATS[skill.element] === target.element) {
        elementBonus = 1.5;  // 克制
      } else if (WUXING_BEATS[target.element] === skill.element) {
        elementBonus = 0.75; // 被克
      }
    }
    
    var dmg = Math.max(1, Math.floor(baseDmg - def * 0.5) * elementBonus);
    
    // 暴击
    var isCrit = Math.random() * 100 < (p.crit + (skill.critBonus || 0));
    if (isCrit) dmg = Math.floor(dmg * p.critDmg);
    
    target.hp -= dmg;
    this.log.push((isCrit ? '暴击！' : '') + '你对' + target.name + '造成' + dmg + '伤害');
    
    // 技能效果
    if (skill.effect) {
      this.applySkillEffect(skill.effect, target, dmg, 'enemy');
    }
    
    // 检查敌人死亡
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      this.log.push(target.name + '被击败了');
      this.onEnemyDie(target);
    }
    
    // 检查战斗结束
    var allDead = true;
    for (var i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].alive) { allDead = false; break; }
    }
    if (allDead) {
      this.endBattle('win');
      return this.getState();
    }
    
    // 敌人回合
    this.enemyTurn();
    
    return this.getState();
  },

  // 敌人回合
  enemyTurn: function() {
    if (!this.inBattle || this.result) return;
    
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive) continue;
      
      // 中毒伤害
      for (var j = e.buffs.length - 1; j >= 0; j--) {
        if (e.buffs[j].type === 'poison') {
          var pdmg = Math.floor(e.maxHp * e.buffs[j].dmgRatio);
          e.hp -= pdmg;
          this.log.push(e.name + '中毒，受到' + pdmg + '伤害');
          e.buffs[j].duration--;
          if (e.buffs[j].duration <= 0) e.buffs.splice(j, 1);
          if (e.hp <= 0) {
            e.hp = 0;
            e.alive = false;
            this.log.push(e.name + '中毒身亡');
            this.onEnemyDie(e);
            continue;
          }
        }
      }
      if (!e.alive) continue;
      
      // 敌人攻击
      var eSkills = e.skills;
      var useSkill = null;
      if (eSkills && eSkills.length > 0) {
        // 30%几率用技能
        if (Math.random() < 0.3) {
          var skillId = eSkills[Math.floor(Math.random() * eSkills.length)];
          useSkill = Game.data.skills[skillId];
        }
      }
      if (!useSkill) useSkill = { power: 1.0, type: 'physical' };
      
      var eAtk = e.atk * (useSkill.power || 1.0);
      var pDef = this.getEffectiveDef();
      var dmg = Math.max(1, Math.floor(eAtk - pDef * 0.5));
      
      // 检查万毒门毒免
      var sect = Game.data.sects[Game.player.sect];
      if (sect && sect.bonus.type === 'poison' && useSkill.effect && useSkill.effect.type === 'poison') {
        // 免疫中毒
      } else if (useSkill.effect) {
        this.applySkillEffect(useSkill.effect, Game.player, dmg, 'player');
      }
      
      Game.player.hp -= dmg;
      this.log.push(e.name + '对你造成' + dmg + '伤害');
      
      if (Game.player.hp <= 0) {
        Game.player.hp = 0;
        this.endBattle('lose');
        return;
      }
    }
    
    // 移除过期buff
    this.cleanupBuffs();
    this.turn++;
  },

  applySkillEffect: function(effect, target, dmg, side) {
    if (!effect) return;
    
    if (effect.type === 'poison' && Math.random() < (effect.chance || 1)) {
      // 万毒门免疫
      if (side === 'player') {
        var sect = Game.data.sects[Game.player.sect];
        if (sect && sect.bonus.type === 'poison') {
          this.log.push('万毒门毒免疫！');
          return;
        }
      }
      
      target.buffs = target.buffs || [];
      target.buffs.push({
        type: 'poison',
        duration: effect.duration || 3,
        dmgRatio: effect.dmgRatio || 0.08
      });
      this.log.push(target.name + '中毒了');
    }
    
    if (effect.type === 'stun' && Math.random() < (effect.chance || 1)) {
      target.buffs = target.buffs || [];
      target.buffs.push({ type: 'stun', duration: effect.duration || 1 });
      this.log.push(target.name + '被眩晕');
    }
    
    if (effect.type === 'drain') {
      var heal = Math.floor(dmg * (effect.ratio || 0.5));
      if (side === 'enemy') {
        Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + heal);
        this.log.push('吸取' + heal + 'HP');
      }
    }
    
    if (effect.type === 'heal' && side === 'enemy') {
      // 仅玩家发动治疗（side='enemy'表示效果施加于敌人方，实际是玩家回血）
      var healAmt = Math.floor(Game.player.maxHp * (effect.power || 1));
      Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + healAmt);
      this.log.push('恢复' + healAmt + 'HP');
    }
  },

  cleanupBuffs: function() {
    // Player battle buffs
    for (var i = this.playerBuffs.length - 1; i >= 0; i--) {
      if (this.playerBuffs[i].battles !== undefined) {
        this.playerBuffs[i].battles--;
        if (this.playerBuffs[i].battles <= 0) this.playerBuffs.splice(i, 1);
      }
    }
  },

  onEnemyDie: function(enemy) {
    // 掉落
    var drops = enemy.drops || [];
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      if (Math.random() < (d.rate || 0.5)) {
        var count = Utils.randInt(d.count[0], d.count[1]);
        Game.addItem(d.id, count);
        var itemName = Game.data.items[d.id] ? Game.data.items[d.id].name : d.id;
        this.log.push('获得' + itemName + ' x' + count);
      }
    }
    
    // 经验
    Game.player.exp += enemy.exp;
    Game.player.spiritStones += enemy.spirit;
    this.log.push('获得经验' + enemy.exp + '，灵石' + enemy.spirit);
    Game.player.stats.monstersKilled++;
  },

  // 逃跑
  flee: function() {
    if (!this.inBattle || this.result) return this.getState();
    var success = Math.random() < 0.6;
    if (success) {
      this.log.push('逃跑成功！');
      this.endBattle('flee');
    } else {
      this.log.push('逃跑失败！');
      this.enemyTurn();
    }
    return this.getState();
  },

  endBattle: function(result) {
    this.autoBattle = false;
    this._lastAutoTick = 0;
    this.result = result;
    this.inBattle = false;
    
    if (result === 'win') {
      this.log.push('战斗胜利！');
    } else if (result === 'lose') {
      this.log.push('你被击败了...');
      
      // 检查续命丹（自动复活）
      var lifePillIdx = Game.findItem('life_pill');
      if (lifePillIdx !== -1) {
        Game.removeItem('life_pill', 1);
        Game.player.hp = Game.player.maxHp;
        this.log.push('续命丹生效，你复活了！');
        Game.player.buffs = Game.player.buffs.filter(function(b) {
          return b.battles === undefined;
        });
        Game.save();
        this.result = 'revive';
        if (this.onEnd) this.onEnd('revive');
        return;
      }
      
      Game.player.hp = Math.floor(Game.player.maxHp * 0.3);
      Game.player.spiritStones = Math.floor(Game.player.spiritStones * 0.9);
      Game.player.stats.deaths++;
      // 回到宗门广场
      var sect = Game.player.sect;
      var homeId = null;
      for (var id in Game.data.map.cells) {
        var c = Game.data.map.cells[id];
        if (c.sect === sect && c.building === 'plaza') { homeId = id; break; }
      }
      Game.player.position = homeId || 'c_10_7';
    } else if (result === 'flee') {
      this.log.push('脱离战斗');
    }
    
    // 清理战斗buff
    Game.player.buffs = Game.player.buffs.filter(function(b) {
      return b.battles === undefined;
    });
    
    Game.save();
    
    if (this.onEnd) this.onEnd(result);
  },

  getState: function() {
    return {
      inBattle: this.inBattle,
      enemies: this.enemies,
      turn: this.turn,
      log: this.log.slice(-15),
      result: this.result,
      autoBattle: this.autoBattle,
      player: {
        name: Game.player.name,
        hp: Game.player.hp,
        maxHp: Game.player.maxHp,
        mp: Game.player.mp,
        maxMp: Game.player.maxMp,
        atk: this.getEffectiveAtk(),
        def: this.getEffectiveDef()
      }
    };
  },

  startAuto: function() {
    this.autoBattle = true;
  },

  stopAuto: function() {
    this.autoBattle = false;
  },

  tickAuto: function() {
    if (!this.autoBattle || !this.inBattle || this.result) return;
    var now = new Date().getTime();
    if (!this._lastAutoTick) this._lastAutoTick = now;
    var interval = this.battleSpeed === 2 ? 500 : 1500;
    if (now - this._lastAutoTick < interval) return;
    this._lastAutoTick = now;
    
    var skillId = this.chooseBestSkill();
    this.playerAttack(skillId);
  },

  chooseBestSkill: function() {
    var p = Game.player;
    var pSkills = p.skills || [];
    var best = 'basic_strike';
    var bestScore = -9999;

    // 敌人生成函数外层的 hp/def 供评分使用
    var enemyHp = 0, enemyDef = 0;
    if (this.enemies.length > 0) {
      var alive = this.enemies.filter(function(e) { return e.alive; });
      if (alive.length > 0) {
        // 以最高血量的敌人为攻击目标
        var main = alive.reduce(function(a, b) { return a.hp > b.hp ? a : b; });
        enemyHp = main.hp;
        enemyDef = main.def;
      }
    }

    // 五行相克表（与 playerAttack 一致）：skill.element 克制 target.element 时 1.5x
    var WUXING_BEATS = { metal: 'wood', wood: 'earth', earth: 'water', water: 'fire', fire: 'metal' };

    // 获取目标的五行属性
    var targetElement = '';
    if (this.enemies.length > 0) {
      for (var ei = 0; ei < this.enemies.length; ei++) {
        if (this.enemies[ei].alive) { targetElement = this.enemies[ei].element || ''; break; }
      }
    }

    for (var i = 0; i < pSkills.length; i++) {
      var sk = Game.data.skills[pSkills[i]];
      if (!sk) continue;
      if (p.mp < (sk.mpCost || 0)) continue;

      var score = 0;
      var power = sk.power || 1;
      var mpCost = sk.mpCost || 0;

      // ========== 治疗类 ==========
      if (sk.type === 'heal') {
        if (p.hp < p.maxHp * 0.25) {
          score = 200; // 危急时刻必治疗
        } else if (p.hp < p.maxHp * 0.5) {
          score = 80; // 半血以下高优先
        } else if (p.hp < p.maxHp * 0.75) {
          score = 20; // 血量健康则低优先
        } else {
          score = -30; // 满血不浪费
        }
        score -= mpCost;

      // ========== 增益类 ==========
      } else if (sk.type === 'buff') {
        score = 15 - mpCost;

      // ========== 伤害类 ==========
      } else {
        // 基础 DPS（power / mpCost，mpCost=0时用10代替）
        var dps = power / Math.max(mpCost, 0.1);
        score = dps * 8;

        // 五行克制加成（基于实际怪物 element）
        if (sk.element && targetElement && WUXING_BEATS[sk.element]) {
          if (WUXING_BEATS[sk.element] === targetElement) {
            score *= 1.5;  // 克制 → 大幅加分
          } else if (WUXING_BEATS[targetElement] === sk.element) {
            score *= 0.75; // 被克 → 减分
          }
        }

        // 敌人高防御时，高基础伤害技能收益更高
        if (enemyDef > 20) {
          score += power * 0.5;
        } else if (enemyDef > 10) {
          score += power * 0.2;
        }

        // 收尾判定：敌人血量低，用小技能节约MP
        if (enemyHp > 0 && power >= enemyHp * 0.8) {
          score += 60; // 足以击杀，高优先
        } else if (enemyHp > 0 && power >= enemyHp * 0.4) {
          score += 20; // 两击内可杀
        } else if (enemyHp > 0 && enemyHp < power * 0.2) {
          score -= 40; // 敌人快死了，大招浪费
        }

        // MP惩罚：血量低时更保守
        if (p.mp < p.maxMp * 0.2) {
          score = score * 0.5 + dps * 4; // 重MP效率
        }

        score -= mpCost;
      }

      if (score > bestScore) {
        bestScore = score;
        best = pSkills[i];
      }
    }
    return best;
  },

  // 获取自动战斗状态摘要（供 renderer 使用）
  getAutoState: function() {
    if (!this.inBattle || !this.autoBattle) return null;
    var skillId = this.chooseBestSkill();
    var skill = Game.data.skills[skillId];
    var reason = '';
    if (!this.enemies || this.enemies.length === 0) return null;
    var alive = this.enemies.filter(function(e) { return e.alive; });
    if (alive.length === 0) return null;
    var main = alive[0];
    if (skill && skill.type === 'heal') {
      reason = '治疗中';
    } else if (main.hp < (skill ? skill.power : 10) * 0.8) {
      reason = '准备击杀';
    } else if (Game.player.hp < Game.player.maxHp * 0.3) {
      reason = '危险！寻找机会';
    } else {
      reason = '进攻中';
    }
    return { skill: skill ? skill.name : '普攻', reason: reason };
  },

};

module.exports = Battle;
