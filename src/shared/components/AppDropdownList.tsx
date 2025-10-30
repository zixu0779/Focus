import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    FlatList,
    Pressable,
    findNodeHandle,
    LayoutChangeEvent, Dimensions, ScrollView
} from "react-native";
import {sessionStyles as styles} from "@/shared/styles/SessionStyle";
import {colors} from "@/shared/styles/themes";
import Feather from "@expo/vector-icons/Feather";

type Item = { id: string; label: string };

type AppDropdownListProps = {
    items: Item[];
    selectedValue: string | null;
    onChange: (id: string) => void;
    placeholder?: string;
    listHeader?: string;
    emptyListPlaceholder?: string;
    renderItem?: (item: Item, selected: boolean) => React.ReactNode;
    maxListHeight?: number;
    dimBackground?: boolean;
    disabled?: boolean;
    panelSlot?: React.ReactNode;
    panelSlotVisible?: boolean;
}

export function AppDropdownList({
                                    items,
                                    selectedValue,
                                    onChange,
                                    placeholder,
                                    listHeader,
                                    emptyListPlaceholder,
                                    renderItem,
                                    maxListHeight = 260,
                                    dimBackground = false,
                                    disabled = false,
                                    panelSlot,
                                    panelSlotVisible = false,
                                }: AppDropdownListProps) {
    const anchorRef = useRef<View>(null);
    const [open, setOpen] = useState(false);
    const [anchorRect, setAnchorRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

    const selected = useMemo(
        () => items.find(i => i.id === selectedValue) ?? null,
        [items, selectedValue]
    );

    const measureAnchor = useCallback(() => {
        anchorRef.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
            setAnchorRect({ x, y, w, h });
        });
    }, []);

    const onOpen = useCallback(() => {
        if (disabled) return;
        measureAnchor();
        setOpen(true);
    }, [disabled, measureAnchor]);

    const onClose = useCallback(() => setOpen(false), []);

    useEffect(() => {
        const sub = Dimensions.addEventListener("change",
            () => open && measureAnchor());
        return () => sub.remove();
    }, [open, measureAnchor]);

    const onAnchorLayout = (e: LayoutChangeEvent) => {
        if (open) measureAnchor();
    };

    return (
        <>
            <View ref={anchorRef} onLayout={onAnchorLayout}>
                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={onOpen}
                    disabled={disabled}
                    style={[styles.card, {
                        borderBottomLeftRadius: panelSlotVisible ? 0 : 12,
                        borderBottomRightRadius: panelSlotVisible ? 0 : 12,
                    }]}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                        <Text style={{ fontSize: 18, fontWeight: "600", color: selected ? "#111827" : "#9CA3AF" }}>
                            {selected ? selected.label : placeholder}
                        </Text>
                        <Text style={{ fontSize: 18, color: "#111827" }}>
                            {open
                                ? <Feather name="chevron-up" size={24} color="black" />
                                : <Feather name="chevron-down" size={24} color="black" />
                            }
                        </Text>
                    </View>
                </TouchableOpacity>

                {panelSlotVisible && (
                    <View style={[styles.card,{
                        borderTopLeftRadius: 0,
                        borderTopRightRadius: 0,
                        paddingVertical: 10,
                    }]}>
                        {panelSlot}
                    </View>
                )}
            </View>

            {/* Hover panel, positioned below the bottom edge of the container */}
            <Modal transparent visible={open} animationType="fade" onRequestClose={onClose}>
                <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: dimBackground ? "rgba(0,0,0,0.35)" : "transparent" }}>
                    {anchorRect && (
                        <View
                            pointerEvents="box-none"
                            style={{
                                position: "absolute",
                                top: anchorRect.y + anchorRect.h + 6,
                                left: 28,
                                right: 28,
                            }}
                        >
                            <View
                                style={[styles.card,{paddingBottom: 8, paddingTop: 8
                                }]}
                            >
                                {/* top header */}
                                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 6, paddingBottom: 12 }}>
                                    <Text style={{ fontSize: 18, fontWeight: "600", }}>
                                        {items.length > 0 ? (listHeader || "Please select") : (emptyListPlaceholder || "No items available")}
                                    </Text>
                                </View>

                                {/* Fixed Height Scroll List*/}
                                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator
                                            style={{ maxHeight: maxListHeight }}>
                                    {items.map((item, i) => {
                                        const isSel = item.id === selectedValue;
                                        return (
                                            <TouchableOpacity
                                                key={item.id}
                                                onPress={() => { onChange(item.id); onClose(); }}
                                                style={{ paddingBottom: 14 }}
                                            >
                                                <View style={{height: 2, backgroundColor: "#F0F0F0", marginBottom: 14,}}/>
                                                {renderItem
                                                    ? renderItem(item, isSel)
                                                    : <Text style={{ fontSize: 18, paddingHorizontal: 4}}>{item.label}</Text>}
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            </View>
                        </View>
                    )}
                </Pressable>
            </Modal>
        </>
    );
}