export const resolveFeatureFlags = (signupValue: string | undefined) => ({
    signup: signupValue === 'true',
})

export const featureFlags = {
    get signup() {
        return resolveFeatureFlags(import.meta.env.VITE_FEATURE_SIGNUP).signup
    },
}
