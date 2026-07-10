class ResourceSystem {
    constructor() {
        this.resources = {
            money: 0,
            qi: 0,
            merit: 0,
            faith: 0,
            contamination: 0
        };
        
        this.experience = {
            body: 0,
            mind: 0,
            dao: 0
        };

        this.experienceLevels = [
            { min: 0, max: 30, name: '凡胎', level: 1 },
            { min: 30, max: 90, name: '练筋', level: 2 },
            { min: 90, max: 190, name: '锻骨', level: 3 },
            { min: 190, max: 340, name: '易髓', level: 4 },
            { min: 340, max: 540, name: '铜皮', level: 5 },
            { min: 540, max: 790, name: '铁骨', level: 6 },
            { min: 790, max: 1090, name: '玉肌', level: 7 },
            { min: 1090, max: 1590, name: '金身', level: 8 },
            { min: 1590, max: Infinity, name: '不灭', level: 9 }
        ];

        this.livingCostInterval = 6;
        this.listeners = [];
    }

    addResource(type, amount) {
        if (this.resources[type] !== undefined) {
            this.resources[type] += amount;
            this.emit('resourceChanged', { type, amount, total: this.resources[type] });
            return true;
        }
        return false;
    }

    removeResource(type, amount) {
        if (this.resources[type] !== undefined && this.resources[type] >= amount) {
            this.resources[type] -= amount;
            this.emit('resourceChanged', { type, amount: -amount, total: this.resources[type] });
            return true;
        }
        return false;
    }

    getResource(type) {
        return this.resources[type] || 0;
    }

    addExperience(attribute, amount) {
        const key = this.getAttributeKey(attribute);
        if (key) {
            this.experience[key] += amount;
            const level = this.getLevel(key);
            
            if (this.checkLevelUp(key)) {
                this.emit('levelUp', { attribute, newLevel: level });
            }
            
            this.emit('experienceChanged', { attribute, amount, total: this.experience[key], level });
            return true;
        }
        return false;
    }

    getAttributeKey(attribute) {
        const keys = { '体魄': 'body', '慧心': 'mind', '道心': 'dao' };
        return keys[attribute] || attribute.toLowerCase();
    }

    getExperience(attribute) {
        const key = this.getAttributeKey(attribute);
        return this.experience[key] || 0;
    }

    getLevel(attributeKey) {
        const exp = this.experience[attributeKey] || 0;
        const level = this.experienceLevels.find(l => exp >= l.min && exp < l.max);
        return level ? level.name : this.experienceLevels[0].name;
    }

    getLevelInfo(attributeKey) {
        const exp = this.experience[attributeKey] || 0;
        const level = this.experienceLevels.find(l => exp >= l.min && exp < l.max);
        if (level) {
            const prevLevel = this.experienceLevels[this.experienceLevels.indexOf(level) - 1];
            const currentExp = prevLevel ? exp - prevLevel.min : exp;
            const levelExp = level.max - level.min;
            return {
                name: level.name,
                level: level.level,
                currentExp,
                levelExp,
                progress: Math.floor((currentExp / levelExp) * 100)
            };
        }
        return null;
    }

    checkLevelUp(attributeKey) {
        const exp = this.experience[attributeKey] || 0;
        const currentLevel = this.experienceLevels.find(l => exp >= l.min && exp < l.max);
        const nextLevelIndex = this.experienceLevels.indexOf(currentLevel) + 1;
        
        if (nextLevelIndex < this.experienceLevels.length) {
            const nextLevel = this.experienceLevels[nextLevelIndex];
            if (exp >= nextLevel.min) {
                return true;
            }
        }
        return false;
    }

    tick(hour) {
        if (hour % this.livingCostInterval === 0) {
            this.consumeLivingCost();
        }

        this.checkContaminationEffects();
    }

    consumeLivingCost() {
        const moneyCards = game.cardManager.getCardsById('resource_money_copper');
        const silverCards = game.cardManager.getCardsById('resource_money_silver');
        
        if (moneyCards.length > 0) {
            game.cardManager.removeCard(moneyCards[0].uniqueId);
            this.emit('livingCostPaid', { type: 'copper' });
        } else if (silverCards.length > 0) {
            game.cardManager.removeCard(silverCards[0].uniqueId);
            this.emit('livingCostPaid', { type: 'silver' });
        } else {
            this.emit('livingCostFailed');
            this.triggerStarvation();
        }
    }

    triggerStarvation() {
        const bodyCards = game.cardManager.getCardsByType('attribute').filter(c => c.getAspectValue('体魄') > 0);
        
        if (bodyCards.length > 0) {
            game.cardManager.addCard({
                id: 'disease_starvation',
                name: '饥寒交迫',
                type: 'disease',
                aspects: [{ name: '体魄', value: -2 }],
                duration: 3
            });
        }
    }

    checkContaminationEffects() {
        const contamination = this.resources.contamination;
        
        if (contamination >= 30 && contamination < 60) {
            const qiCards = game.cardManager.getCardsById('resource_qi_clear');
            if (qiCards.length > 0 && Math.random() < 0.1) {
                const card = qiCards[0];
                game.cardManager.removeCard(card.uniqueId);
                game.cardManager.addCard({
                    id: 'resource_qi_corrupted',
                    name: '浊煞·鬼气',
                    type: 'resource',
                    aspects: [{ name: '浊煞', value: 1 }, { name: '太阴', value: 2 }],
                    duration: -1
                });
            }
        }
        
        if (contamination >= 60 && contamination < 100) {
            if (Math.random() < 0.05) {
                game.cardManager.addCard({
                    id: 'effect_corruption',
                    name: '诡变',
                    type: 'effect',
                    aspects: [{ name: '污染', value: 1 }],
                    duration: 5
                });
            }
        }
        
        if (contamination >= 100) {
            this.emit('contaminationCritical');
        }
    }

    addContamination(amount) {
        this.resources.contamination = Math.min(100, this.resources.contamination + amount);
        this.emit('contaminationChanged', { amount, total: this.resources.contamination });
    }

    removeContamination(amount) {
        this.resources.contamination = Math.max(0, this.resources.contamination - amount);
        this.emit('contaminationChanged', { amount: -amount, total: this.resources.contamination });
    }

    getTotalQi() {
        const clearQi = game.cardManager.getCardsById('resource_qi_clear').length;
        const concentratedQi = game.cardManager.getCardsById('resource_qi_concentrated').length * 2;
        const pureQi = game.cardManager.getCardsById('resource_qi_pure').length * 3;
        return clearQi + concentratedQi + pureQi;
    }

    getTotalMoney() {
        const copper = game.cardManager.getCardsById('resource_money_copper').length;
        const silver = game.cardManager.getCardsById('resource_money_silver').length * 3;
        const ingot = game.cardManager.getCardsById('resource_money_ingot').length * 5;
        return copper + silver + ingot;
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

    toJSON() {
        return {
            resources: this.resources,
            experience: this.experience
        };
    }

    loadFromJSON(data) {
        Object.assign(this.resources, data.resources || {});
        Object.assign(this.experience, data.experience || {});
    }
}