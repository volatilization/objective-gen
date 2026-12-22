// Adam — the first object. Every assembled object in a program spreads it
// inline, so the whole origin chain descends from one primordial object.
//
// The state contract is derived, not declared: functions are methods, state
// is every other own property of an object. getOrigin builds a view — the
// origin's methods plus the data the proxy carries — so types built on top
// of this object work with any user wrapper over their origins without
// either side knowing the other's fields. `bun build --aot --explain` flags
// the dynamic writes here as a slow path — that is the accepted price of the
// extension contract, not an oversight.
export default Object.freeze({
    getOrigin(proxy = this) {
        const view = { ...(this.origin ?? this) };

        for (const key of Object.keys(proxy)) {
            if (key !== 'origin' && typeof proxy[key] !== 'function') {
                view[key] = proxy[key];
            }
        }

        return view;
    },
});
