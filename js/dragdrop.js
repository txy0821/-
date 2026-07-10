class DragDropSystem {
    constructor(cardTable, actionSlots) {
        this.cardTable = cardTable;
        this.actionSlots = actionSlots;
        this.draggedCard = null;
        this.dragOffset = { x: 0, y: 0 };
        this.currentTargetSlot = null;
        this.dropHandlers = [];
        this.init();
    }

    init() {
        this.cardTable.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.actionSlots.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.actionSlots.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.actionSlots.addEventListener('drop', (e) => this.handleDrop(e));
        document.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    }

    handleMouseDown(e) {
        const cardElement = e.target.closest('.card');
        if (!cardElement) return;

        e.preventDefault();
        const rect = cardElement.getBoundingClientRect();
        this.dragOffset = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
        this.draggedCard = cardElement;
        cardElement.classList.add('dragging');
    }

    handleMouseMove(e) {
        if (!this.draggedCard) return;

        e.preventDefault();
        const x = e.clientX - this.dragOffset.x;
        const y = e.clientY - this.dragOffset.y;

        this.draggedCard.style.position = 'fixed';
        this.draggedCard.style.left = x + 'px';
        this.draggedCard.style.top = y + 'px';
        this.draggedCard.style.width = '140px';

        this.updateTargetSlot(e.clientX, e.clientY);
    }

    handleMouseUp(e) {
        if (!this.draggedCard) return;

        const wasInSlot = this.currentTargetSlot;
        
        this.draggedCard.classList.remove('dragging');
        this.draggedCard.style.position = '';
        this.draggedCard.style.left = '';
        this.draggedCard.style.top = '';
        this.draggedCard.style.width = '';

        if (wasInSlot) {
            wasInSlot.classList.remove('accepting', 'rejecting');
            this.tryDrop(this.draggedCard, wasInSlot);
        }

        this.draggedCard = null;
        this.currentTargetSlot = null;
    }

    handleDragOver(e) {
        e.preventDefault();
        const slot = e.target.closest('.action-slot');
        if (slot) {
            this.currentTargetSlot = slot;
        }
    }

    handleDragLeave(e) {
        const slot = e.target.closest('.action-slot');
        if (slot === this.currentTargetSlot) {
            slot.classList.remove('accepting', 'rejecting');
            this.currentTargetSlot = null;
        }
    }

    handleDrop(e) {
        e.preventDefault();
        const slot = e.target.closest('.action-slot');
        if (slot && this.draggedCard) {
            this.tryDrop(this.draggedCard, slot);
        }
        this.draggedCard = null;
        this.currentTargetSlot = null;
    }

    updateTargetSlot(x, y) {
        const elements = document.elementsFromPoint(x, y);
        const slot = elements.find(el => el.classList && el.classList.contains('action-slot'));

        if (this.currentTargetSlot && this.currentTargetSlot !== slot) {
            this.currentTargetSlot.classList.remove('accepting', 'rejecting');
        }

        if (slot) {
            this.currentTargetSlot = slot;
            this.checkSlotAcceptance(slot);
        } else {
            this.currentTargetSlot = null;
        }
    }

    checkSlotAcceptance(slot) {
        const cardUniqueId = this.draggedCard.dataset.cardId;
        const slotAction = slot.dataset.action;

        const canAccept = this.validateDrop(cardUniqueId, slotAction);
        
        slot.classList.remove('accepting', 'rejecting');
        if (canAccept) {
            slot.classList.add('accepting');
        } else {
            slot.classList.add('rejecting');
        }

        return canAccept;
    }

    validateDrop(cardUniqueId, slotAction) {
        const card = game.cardManager.getCard(cardUniqueId);
        if (!card) return false;

        const actionConfig = game.actionSystem.getAction(slotAction);
        if (!actionConfig) return false;

        if (actionConfig.requiredAspects) {
            const aspectSystem = game.aspectSystem;
            const match = aspectSystem.checkAspectMatch([card], actionConfig.requiredAspects);
            return match.success;
        }

        if (actionConfig.allowedTypes) {
            return actionConfig.allowedTypes.includes(card.type);
        }

        return true;
    }

    tryDrop(cardElement, slot) {
        const cardUniqueId = cardElement.dataset.cardId;
        const slotAction = slot.dataset.action;

        if (this.validateDrop(cardUniqueId, slotAction)) {
            this.emit('cardDropped', { cardUniqueId, slotAction });
            slot.classList.remove('accepting', 'rejecting');
        } else {
            slot.classList.add('rejecting');
            setTimeout(() => {
                slot.classList.remove('rejecting');
            }, 300);
        }
    }

    onDrop(callback) {
        this.dropHandlers.push(callback);
    }

    emit(event, data) {
        if (event === 'cardDropped') {
            this.dropHandlers.forEach(handler => handler(data));
        }
    }

    createCardElement(card) {
        const div = document.createElement('div');
        div.className = 'card';
        div.dataset.cardId = card.uniqueId;
        div.draggable = true;

        const typeClass = this.getTypeClass(card.type);
        div.innerHTML = `
            <div class="card-status">
                ${card.hasStatus('locked') ? '<div class="status-tag status-locked"></div>' : ''}
                ${card.hasStatus('contaminated') ? '<div class="status-tag status-contaminated"></div>' : ''}
                ${card.hasStatus('blessed') ? '<div class="status-tag status-blessed"></div>' : ''}
            </div>
            <div class="card-type ${typeClass}">${this.getTypeName(card.type)}</div>
            <div class="card-name">${card.name}</div>
            <div class="card-aspects">
                ${card.aspects.map(a => `
                    <div class="aspect-item">
                        <span class="aspect-name">${a.name}</span>
                        <span class="aspect-value">${a.value}</span>
                    </div>
                `).join('')}
            </div>
        `;

        div.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', card.uniqueId);
            e.dataTransfer.effectAllowed = 'move';
        });

        return div;
    }

    getTypeClass(type) {
        const classMap = {
            'attribute': 'type-attribute',
            'resource': 'type-resource',
            'effect': 'type-effect',
            'book': 'type-book',
            'weapon': 'type-weapon',
            'material': 'type-material',
            'character': 'type-character',
            'location': 'type-location',
            'ambition': 'type-ambition',
            'disease': 'type-disease'
        };
        return classMap[type] || 'type-resource';
    }

    getTypeName(type) {
        const nameMap = {
            'attribute': '属性',
            'resource': '资源',
            'effect': '影响',
            'book': '典籍',
            'weapon': '法器',
            'material': '原料',
            'character': '角色',
            'location': '地点',
            'ambition': '求道之志',
            'disease': '病症'
        };
        return nameMap[type] || type;
    }

    renderCards(cards) {
        this.cardTable.innerHTML = '';
        cards.forEach(card => {
            const element = this.createCardElement(card);
            this.cardTable.appendChild(element);
        });
    }

    renderActionSlots(actions) {
        this.actionSlots.innerHTML = '';
        actions.forEach(action => {
            const slot = document.createElement('div');
            slot.className = 'action-slot';
            slot.dataset.action = action.id;
            slot.innerHTML = `
                <div class="action-icon">${action.icon}</div>
                <div class="action-name">${action.name}</div>
                <div class="action-desc">${action.description}</div>
            `;
            this.actionSlots.appendChild(slot);
        });
    }
}