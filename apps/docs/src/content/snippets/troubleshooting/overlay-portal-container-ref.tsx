// Opens on body: the ref is still null on the first render.
<LightboxOverlay {...props} portalContainer={themeRef.current} />

// Reads the ref when the overlay opens.
<LightboxOverlay {...props} portalContainer={() => themeRef.current} />
