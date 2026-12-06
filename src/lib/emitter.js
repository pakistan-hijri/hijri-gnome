/**
 * Minimal synchronous event emitter used to decouple data, domain, and UI.
 */
export class Emitter {
    #handlers = new Map();

    /** Subscribe to an event and return an unsubscribe function. */
    on(name, handler) {
        let set = this.#handlers.get(name);
        if (set === undefined) {
            set = new Set();
            this.#handlers.set(name, set);
        }
        set.add(handler);
        return () => this.off(name, handler);
    }

    /** Subscribe for a single delivery. */
    once(name, handler) {
        const off = this.on(name, (...args) => {
            off();
            handler(...args);
        });
        return off;
    }

    /** Remove a previously registered handler. */
    off(name, handler) {
        this.#handlers.get(name)?.delete(handler);
    }

    /** Deliver an event to every current handler; a throwing handler is isolated. */
    emit(name, ...args) {
        const set = this.#handlers.get(name);
        if (set === undefined) return;
        for (const handler of [...set]) {
            try {
                handler(...args);
            } catch (error) {
                console.error(`[hijri] listener for "${name}" failed:`, error);
            }
        }
    }

    /** Drop every handler; used when the extension is disabled. */
    clear() {
        this.#handlers.clear();
    }
}
