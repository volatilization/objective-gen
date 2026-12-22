# objective-adam

The primordial object for spread-composed programs.

One frozen object — `adam` — that gives every spread-composed object an
`origin` chain and a `getOrigin(proxy)` view: the origin's methods plus the
data the proxy carries.

## The contract

- Functions are methods; every other own property is data.
- Data spreads onto objects; `origin` is a reference to the previous level.
- `getOrigin(proxy)` returns the origin's methods with the proxy's data
  overlaid (`origin` itself is excluded and stays from the origin object).
- Nothing is declared anywhere: a wrapper over any origin works without
  either side knowing the other's fields.

## Example

```javascript
import adam from 'objective-gen';

const x = {
    ...adam,

    getPropX() {
        return this.propx;
    },
};

const y = {
    ...adam,

    getPropY() {
        return this.propy;
    },
};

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

const implX = { ...x, propx: 'clear propx' };
implX.getPropX(); // clear propx;

const anotherImplX = {
    ...overridedX,
    origin: x,
    propx: 'clear propx',
    anotherx: 'overrided propx',
}; // { ...overrideX, origin: implX, anotherx: 'overrided propx' };
anotherImplX.getPropX(); // 'overrided propx'

const mutatedImplX = { ...mutatedX, origin: implX };
mutatedImplX.getPropX(); // 'clear propx was mutated'

const compositionOne = {
    ...mutatedX,
    ...overridedX,
    origin: implX,
    anotherx: 'overrided propx',
};
compositionOne.getPropX(); // overrided propx

const compositionTwo = {
    ...overridedX,
    ...mutatedX,
    origin: implX,
    anotherx: 'another overrided propx',
};
compositionOne.getPropX(); // another overrided propx was mutated

const compositionThree = {
    ...mutatedX,
    origin: anotherImplX,
};
compositionThree.getPropX(); // overrided propx was mutated

const compositionFoure = {
    ...overridedX,
    origin: mutatedImplX,
    anotherx: 'yet another overrided propx',
};
compositionFoure.getPropX(); // yet another overrided propx

const compositionFive = {
    ...mutatedImplX,
    origin: mutatedImplX,
};
compositionFive.getPropX(); // clear propx was mutated was mutated

const another = { ...y, ...mutatedX, origin: implX, propy: 'clear propy' };
another.getPropY(); // 'clear propy'
```

## License

[ISC](LICENSE)
