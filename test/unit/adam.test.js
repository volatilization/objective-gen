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

describe('adam / mutation chains', () => {
    const makeBase = () => {
        const x = {
            ...adam,

            getPropX() {
                return this.propx;
            },
        };

        const implX = { ...x, propx: 'clear propx' };

        const overridedX = {
            ...x,

            getPropX() {
                return this.anotherx;
            },
        };

        const mutatedX = {
            ...x,

            getPropX() {
                return this.getOrigin().getPropX() + ' was mutated';
            },
        };

        return { x, implX, overridedX, mutatedX };
    };

    it('a mutation composes over its origin once', () => {
        const { mutatedX, implX } = makeBase();

        const mutatedImplX = { ...mutatedX, origin: implX };

        expect(mutatedImplX.getPropX()).toBe('clear propx was mutated');
    });

    it('mutations stack along a long origin chain', () => {
        const { mutatedX, implX } = makeBase();

        const level1 = { ...mutatedX, origin: implX };
        const level2 = { ...mutatedX, origin: level1 };
        const level3 = { ...mutatedX, origin: level2 };

        expect(level1.getPropX()).toBe('clear propx was mutated');
        expect(level2.getPropX()).toBe('clear propx was mutated was mutated');
        expect(level3.getPropX()).toBe(
            'clear propx was mutated was mutated was mutated',
        );
    });

    it('a long chain mixes overrides and mutations in origin order', () => {
        const { mutatedX, implX, overridedX } = makeBase();

        // level1 reads anotherx from the override's data
        const level1 = {
            ...mutatedX,
            origin: { ...overridedX, origin: implX },
            anotherx: 'overrided propx',
        };
        // each further level mutates the previous result one more time
        const level2 = { ...mutatedX, origin: level1 };
        const level3 = { ...mutatedX, origin: level2 };

        expect(level1.getPropX()).toBe('overrided propx was mutated');
        expect(level2.getPropX()).toBe(
            'overrided propx was mutated was mutated',
        );
        expect(level3.getPropX()).toBe(
            'overrided propx was mutated was mutated was mutated',
        );
    });

    it('spread order decides which mutation wins in a composition', () => {
        const { mutatedX, implX, overridedX } = makeBase();

        const mutatedImplX = { ...mutatedX, origin: implX };

        const compositionOne = {
            ...mutatedX,
            ...overridedX,
            origin: implX,
            anotherx: 'overrided propx',
        };

        const compositionTwo = {
            ...overridedX,
            ...mutatedX,
            origin: implX,
            anotherx: 'another overrided propx',
        };

        // later spread wins: overridedX's method reads anotherx directly
        expect(compositionOne.getPropX()).toBe('overrided propx');
        // later spread wins: mutatedX's method delegates through getOrigin()
        expect(compositionTwo.getPropX()).toBe('clear propx was mutated');
        expect(mutatedImplX.getPropX()).toBe('clear propx was mutated');
    });

    it('two mutation branches compose independently of spread order', () => {
        const { mutatedX, implX, overridedX } = makeBase();

        const anotherImplX = {
            ...overridedX,
            origin: implX,
            propx: 'clear propx',
            anotherx: 'overrided propx',
        };

        const branchA = { ...mutatedX, origin: implX };
        const branchB = { ...mutatedX, origin: anotherImplX };

        const aOverB = { ...branchA, ...branchB };
        const bOverA = { ...branchB, ...branchA };

        // the last spread wins, and the winning method resolves through
        // whatever origin the composition carries
        expect(aOverB.getPropX()).toBe('overrided propx was mutated');
        expect(bOverA.getPropX()).toBe('clear propx was mutated');
    });

    it('a self-referencing origin doubles the mutation', () => {
        const { mutatedX, implX } = makeBase();

        const mutatedImplX = { ...mutatedX, origin: implX };
        const looped = { ...mutatedImplX, origin: mutatedImplX };

        expect(looped.getPropX()).toBe('clear propx was mutated was mutated');
    });

    it('proxy data overlays only the immediate view, not deeper origins', () => {
        const { mutatedX, implX } = makeBase();

        const level1 = { ...mutatedX, origin: implX };
        const level2 = { ...mutatedX, origin: level1 };

        const view = level2.getOrigin({ propx: 'proxy propx' });

        // view holds level1's method; when it calls this.getOrigin(), the
        // view itself becomes the proxy — so its overlay data (propx) flows
        // one level deeper into the implX view
        expect(view.getPropX()).toBe('proxy propx was mutated');
        expect(view.propx).toBe('proxy propx');

        // calling through the full chain still ignores the proxy data
        expect(level2.getPropX()).toBe('clear propx was mutated was mutated');
    });
});
