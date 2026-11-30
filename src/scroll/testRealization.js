import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react'


const ScrollCallbackContext = createContext(undefined)

export const ScrollCallbackProvider = ({
                                           children,
                                       }) => {
    const [scrollElementRef, setScrollElementRef] =
        useState(null)
    const subscribersRef = useRef(new Set())

    useEffect(() => {
        if (!scrollElementRef) {
            return
        }

        const handleScroll = () => {
            const top = scrollElementRef.scrollTop

            subscribersRef.current.forEach((callback) => callback(top))
        }

        scrollElementRef.addEventListener('scroll', handleScroll, {passive: true})

        return () => scrollElementRef.removeEventListener('scroll', handleScroll)
    }, [scrollElementRef])

    const subscribeScroll = useCallback(
        (callback) => {
            subscribersRef.current.add(callback)

            const el = scrollElementRef

            if (el) {
                callback(el.scrollTop)
            }

            return () => {
                subscribersRef.current.delete(callback)
            }
        },
        [scrollElementRef]
    )

    return (
        <ScrollCallbackContext.Provider
            value={{
                scrollElementRef,
                setScrollElementRef,
                subscribeScroll,
            }}
        >
            {children}
        </ScrollCallbackContext.Provider>
    )
}

export const useScrollCallback = () => {
    const context = useContext(ScrollCallbackContext)

    if (!context) {
        throw new Error(
            'useScrollCallback must be used within ScrollCallbackProvider'
        )
    }

    return context
}
