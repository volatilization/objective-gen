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
import adam from 'objective-adam';

const request = {
    ...adam,
    getHeaders() {
        return this.stream.headers;
    },

    origin: {
        ...adam,
        getBody() {
            return this.body;
        },
    },

    stream: { headers: { 'content-type': 'text/plain' } },
    body: { x: 'x0' },
};

request.getBody(); // { x: 'x0' } — origin method, own data

const view = request.getOrigin({ body: { x: 'x1' } });
view.getHeaders(); // { 'content-type': 'text/plain' } — origin methods
view.getBody(); // { x: 'x1' } — proxy data
```

## License

[ISC](LICENSE)
