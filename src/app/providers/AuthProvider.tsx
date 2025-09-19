import React, {createContext, useContext, useEffect, useMemo, useRef, useState} from "react";
import { onIdTokenChanged, reload, getIdToken, type User } from "firebase/auth";
import {auth, forceRefreshCurrentUser} from "@/shared/firebase";

export type Phase = "signedOut" | "needsVerify" | "signedIn";

export type AuthCtx = {
    user: User | null;
    phase: Phase;
    loading: boolean;
    refreshAuth: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({
    user: null,
    phase: "signedOut",
    loading: true,
    refreshAuth: async () => {},
});

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [verifiedTick, setVerifiedTick] = useState<number>(0);
    const refreshingRef = useRef(false);

    const refreshAuth = async () => {
        if (!auth.currentUser) return;
        try {
            refreshingRef.current = true;
            await forceRefreshCurrentUser();
        } finally {
            refreshingRef.current = false;
            setVerifiedTick((t) => t + 1);
        }
    };

    useEffect(() => {
        const unsub = onIdTokenChanged(auth, async (u) => {
            setUser(u);
            if (u && !refreshingRef.current) {
                await refreshAuth();
            }
            setLoading(false);
        });
        return unsub;
    }, []);

    const phase: Phase = useMemo(() => {
        if (!user) return "signedOut";
        return user.emailVerified ? "signedIn" : "needsVerify";
    }, [user, verifiedTick]);

    return (
        <Ctx.Provider value={{ user, phase, loading, refreshAuth }}>
            {children}
        </Ctx.Provider>
    );
};

export const useAuth = () => useContext(Ctx);
