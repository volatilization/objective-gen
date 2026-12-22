import { describe, it, expect } from 'bun:test';

import adam from 'objective-adam';

describe('adam', () => {
    it('getOrigin copies the object itself when there is no origin', () => {
        const obj = { ...adam, x: 'x', y: 1 };

        const origin = obj.getOrigin();

        expect(origin.x).toBe('x');
        expect(origin.y).toBe(1);
        expect(origin).not.toBe(obj);
    });

    it('getOrigin takes data from the proxy', () => {
        const obj = { ...adam, stream: 'origin-stream' };

        const origin = obj.getOrigin({ stream: 'proxy-stream' });

        expect(origin.stream).toBe('proxy-stream');
    });

    it('getOrigin carries proxy data over the origin object', () => {
        const base = { ...adam, stream: 'base-stream' };
        const derived = {
            ...adam,
            origin: base,
            stream: 'origin-stream',
            body: 'origin-body',
        };

        const origin = derived.getOrigin({
            stream: 'proxy-stream',
            body: 'proxy-body',
        });

        expect(origin.stream).toBe('proxy-stream');
        expect(origin.body).toBe('proxy-body');
    });

    it('getOrigin copies data but keeps origin methods', () => {
        const base = {
            ...adam,
            getBody() {
                return 'origin';
            },
        };
        const derived = {
            ...adam,
            origin: base,
            getBody() {
                return 'derived';
            },
            body: 'data',
        };

        const view = derived.getOrigin({
            body: 'proxy-data',
            getBody() {
                return 'proxy';
            },
        });

        expect(view.getBody()).toBe('origin');
        expect(view.body).toBe('proxy-data');
    });

    it('getOrigin keeps the origin reference from the origin object', () => {
        const root = { ...adam };
        const mid = { ...adam, origin: root };
        const leaf = { ...adam, origin: mid };

        const view = leaf.getOrigin({ origin: 'hijack' });

        expect(view.origin).toBe(root);
    });
});
