class Card {
    constructor(data) {
        this.id = data.id || this.generateId();
        this.name = data.name || '未命名卡牌';
        this.type = data.type || 'resource';
        this.aspects = data.aspects || [];
        this.duration = data.duration !== undefined ? data.duration : -1;
        this.stackLimit = data.stackLimit || 1;
        this.status = data.status || [];
        this.description = data.description || '';
        this.imageIndex = data.imageIndex || 0;
        this.uniqueId = `${this.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        this.createdAt = Date.now();
        this.readProgress = data.readProgress || 0;
        this.maxReadProgress = data.maxReadProgress || 0;
        this.equipped = data.equipped || false;
        this.durability = data.durability !== undefined ? data.durability : null;
        this.owner = data.owner || null;
        this.location = data.location || null;
    }

    generateId() {
        return 'card_' + Math.random().toString(36).substr(2, 9);
    }

    getAspectValue(aspectName) {
        const aspect = this.aspects.find(a => a.name === aspectName);
        return aspect ? aspect.value : 0;
    }

    addAspect(aspectName, value) {
        const existing = this.aspects.find(a => a.name === aspectName);
        if (existing) {
            existing.value += value;
        } else {
            this.aspects.push({ name: aspectName, value });
        }
    }

    removeAspect(aspectName) {
        this.aspects = this.aspects.filter(a => a.name !== aspectName);
    }

    hasStatus(statusName) {
        return this.status.includes(statusName);
    }

    addStatus(statusName) {
        if (!this.hasStatus(statusName)) {
            this.status.push(statusName);
        }
    }

    removeStatus(statusName) {
        this.status = this.status.filter(s => s !== statusName);
    }

    isPermanent() {
        return this.duration < 0;
    }

    decreaseDuration() {
        if (this.duration > 0) {
            this.duration--;
            return this.duration <= 0;
        }
        return false;
    }

    canStackWith(otherCard) {
        return this.id === otherCard.id && 
               !this.hasStatus('locked') && 
               !otherCard.hasStatus('locked');
    }

    clone() {
        return new Card({
            id: this.id,
            name: this.name,
            type: this.type,
            aspects: JSON.parse(JSON.stringify(this.aspects)),
            duration: this.duration,
            stackLimit: this.stackLimit,
            status: [...this.status],
            description: this.description,
            imageIndex: this.imageIndex,
            readProgress: this.readProgress,
            maxReadProgress: this.maxReadProgress,
            equipped: this.equipped,
            durability: this.durability,
            owner: this.owner,
            location: this.location
        });
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            type: this.type,
            aspects: this.aspects,
            duration: this.duration,
            stackLimit: this.stackLimit,
            status: this.status,
            description: this.description,
            imageIndex: this.imageIndex,
            readProgress: this.readProgress,
            maxReadProgress: this.maxReadProgress,
            equipped: this.equipped,
            durability: this.durability,
            owner: this.owner,
            location: this.location
        };
    }
}

class CardManager {
    constructor() {
        this.cards = [];
        this.listeners = [];
    }

    addCard(card) {
        if (!(card instanceof Card)) {
            card = new Card(card);
        }
        this.cards.push(card);
        this.emit('cardAdded', { card });
        return card;
    }

    removeCard(uniqueId) {
        const index = this.cards.findIndex(c => c.uniqueId === uniqueId);
        if (index !== -1) {
            const removed = this.cards.splice(index, 1)[0];
            this.emit('cardRemoved', { card: removed });
            return removed;
        }
        return null;
    }

    getCard(uniqueId) {
        return this.cards.find(c => c.uniqueId === uniqueId);
    }

    getCardsById(cardId) {
        return this.cards.filter(c => c.id === cardId);
    }

    getCardsByType(type) {
        return this.cards.filter(c => c.type === type);
    }

    getCardsByAspect(aspectName, minValue = 1) {
        return this.cards.filter(c => c.getAspectValue(aspectName) >= minValue);
    }

    getCardsWithStatus(statusName) {
        return this.cards.filter(c => c.hasStatus(statusName));
    }

    getAllCards() {
        return [...this.cards];
    }

    countCardsById(cardId) {
        return this.cards.filter(c => c.id === cardId).length;
    }

    countCardsByType(type) {
        return this.cards.filter(c => c.type === type).length;
    }

    updateCard(uniqueId, updates) {
        const card = this.getCard(uniqueId);
        if (card) {
            Object.assign(card, updates);
            this.emit('cardUpdated', { card });
            return true;
        }
        return false;
    }

    clearAllCards() {
        const removed = [...this.cards];
        this.cards = [];
        this.emit('cardsCleared', { cards: removed });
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

    tick() {
        const expiredCards = [];
        this.cards.forEach(card => {
            if (card.decreaseDuration()) {
                expiredCards.push(card.uniqueId);
            }
        });
        expiredCards.forEach(id => this.removeCard(id));
    }

    toJSON() {
        return this.cards.map(c => c.toJSON());
    }

    loadFromJSON(data) {
        this.clearAllCards();
        data.forEach(cardData => {
            this.addCard(new Card(cardData));
        });
    }
}