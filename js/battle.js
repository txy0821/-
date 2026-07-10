class BattleSystem {
    constructor() {
        this.battles = [];
        this.listeners = [];
        this.postureTypes = ['attack', 'strategy', 'spirit'];
        this.postureNames = { 'attack': '攻伐', 'strategy': '谋略', 'spirit': '灵御' };
    }

    startBattle(opponent, playerCards) {
        const battle = {
            id: `battle_${Date.now()}`,
            opponent,
            playerCards: [...playerCards],
            round: 1,
            playerPosture: 'attack',
            opponentPosture: this.getRandomPosture(),
            playerHealth: 100,
            opponentHealth: 100,
            playerMental: 100,
            opponentMental: 100,
            isActive: true
        };

        this.battles.push(battle);
        this.emit('battleStarted', { battle });
        return battle;
    }

    getRandomPosture() {
        return this.postureTypes[Math.floor(Math.random() * this.postureTypes.length)];
    }

    selectPosture(battleId, posture) {
        const battle = this.getBattle(battleId);
        if (battle && battle.isActive) {
            battle.playerPosture = posture;
            this.emit('postureSelected', { battle, posture });
            return true;
        }
        return false;
    }

    playCard(battleId, cardUniqueId) {
        const battle = this.getBattle(battleId);
        if (!battle || !battle.isActive) return { success: false };

        const card = game.cardManager.getCard(cardUniqueId);
        if (!card) return { success: false, reason: '卡牌不存在' };

        if (!this.canUseCardInBattle(card)) {
            return { success: false, reason: '此卡牌无法用于战斗' };
        }

        const result = this.calculateAttack(battle, card);
        
        battle.round++;
        
        if (battle.opponentMental <= 0) {
            this.endBattle(battle, 'victory');
        } else if (battle.playerMental <= 0) {
            this.endBattle(battle, 'defeat');
        } else {
            this.opponentTurn(battle);
        }

        return { success: true, result };
    }

    canUseCardInBattle(card) {
        const validTypes = ['weapon', 'effect', 'resource'];
        return validTypes.includes(card.type) || 
               card.aspects.some(a => ['攻击', '防御', '法术', '太阴', '太阳'].includes(a.name));
    }

    calculateAttack(battle, card) {
        const playerPosture = battle.playerPosture;
        const opponentPosture = battle.opponentPosture;
        
        let baseDamage = 0;
        let mentalDamage = 0;

        card.aspects.forEach(aspect => {
            if (aspect.name === '攻击' || aspect.name === '太阳' || aspect.name === '太阴') {
                baseDamage += aspect.value;
            }
            if (aspect.name === '法术') {
                mentalDamage += aspect.value * 2;
            }
        });

        const postureBonus = this.getPostureBonus(playerPosture, opponentPosture);
        const counterBonus = this.checkCounter(battle, card);

        const totalDamage = Math.floor((baseDamage + mentalDamage) * postureBonus * counterBonus);
        const mentalDamageDealt = Math.floor(totalDamage * 0.6);
        const healthDamageDealt = Math.floor(totalDamage * 0.4);

        battle.opponentMental -= mentalDamageDealt;
        battle.opponentHealth -= healthDamageDealt;

        return {
            damage: totalDamage,
            mentalDamage: mentalDamageDealt,
            healthDamage: healthDamageDealt,
            postureBonus,
            counterBonus
        };
    }

    getPostureBonus(attackPosture, defensePosture) {
        const bonuses = {
            'attack': { 'attack': 1, 'strategy': 0.5, 'spirit': 1.5 },
            'strategy': { 'attack': 1.5, 'strategy': 1, 'spirit': 0.5 },
            'spirit': { 'attack': 0.5, 'strategy': 1.5, 'spirit': 1 }
        };
        return bonuses[attackPosture][defensePosture] || 1;
    }

    checkCounter(battle, card) {
        const opponentAspects = battle.opponent.aspects || [];
        
        for (const aspect of card.aspects) {
            const counterAspect = game.aspectSystem.aspectCounters[aspect.name];
            if (counterAspect) {
                const opponentHasCounter = opponentAspects.some(a => a.name === counterAspect);
                if (opponentHasCounter) {
                    return 0.5;
                }
                const playerHasCounter = card.aspects.some(a => a.name === counterAspect);
                if (!playerHasCounter) {
                    return 1.5;
                }
            }
        }
        return 1;
    }

    opponentTurn(battle) {
        battle.opponentPosture = this.getRandomPosture();
        
        let damage = 0;
        const opponentStrength = battle.opponent.strength || 10;
        
        damage = Math.floor(opponentStrength * this.getPostureBonus(battle.opponentPosture, battle.playerPosture));
        
        battle.playerMental -= Math.floor(damage * 0.6);
        battle.playerHealth -= Math.floor(damage * 0.4);

        this.emit('opponentAction', { 
            battle, 
            posture: battle.opponentPosture, 
            damage 
        });

        if (battle.playerMental <= 0) {
            this.endBattle(battle, 'defeat');
        }
    }

    endBattle(battle, outcome) {
        battle.isActive = false;
        
        if (outcome === 'victory') {
            this.handleVictory(battle);
        } else {
            this.handleDefeat(battle);
        }

        this.emit('battleEnded', { battle, outcome });
        this.battles = this.battles.filter(b => b.id !== battle.id);
    }

    handleVictory(battle) {
        const rewards = [];
        
        if (battle.opponent.rewards) {
            battle.opponent.rewards.forEach(reward => {
                if (reward.type === 'card') {
                    game.cardManager.addCard(reward.card);
                    rewards.push(reward.card.name);
                } else if (reward.type === 'resource') {
                    game.resourceSystem.addResource(reward.resource, reward.amount);
                    rewards.push(`${reward.resource} +${reward.amount}`);
                } else if (reward.type === 'experience') {
                    game.resourceSystem.addExperience(reward.attribute, reward.amount);
                    rewards.push(`${reward.attribute}经验 +${reward.amount}`);
                }
            });
        }

        game.resourceSystem.addExperience('体魄', 10);
        rewards.push('体魄经验 +10');

        this.emit('battleVictory', { battle, rewards });
    }

    handleDefeat(battle) {
        game.cardManager.addCard({
            id: 'effect_defeat',
            name: '重伤',
            type: 'effect',
            aspects: [{ name: '体魄', value: -3 }, { name: '道心', value: -1 }],
            duration: 5
        });

        if (Math.random() < 0.2) {
            game.cardManager.addCard({
                id: 'disease_trauma',
                name: '战伤',
                type: 'disease',
                aspects: [{ name: '体魄', value: -2 }],
                duration: 7
            });
        }

        this.emit('battleDefeat', { battle });
    }

    getBattle(battleId) {
        return this.battles.find(b => b.id === battleId);
    }

    hasActiveBattle() {
        return this.battles.some(b => b.isActive);
    }

    on(event, callback) {
        this.listeners.push({ event, callback });
    }

    off(event, callback) {
        this.listeners = this.listeners.filter(l => !(l.event === event && l.callback === callback));
    }

    emit(event, data) {
        this.listeners.forEach(listener => {
            if (listener.event === event) {
                listener.callback(data);
            }
        });
    }
}