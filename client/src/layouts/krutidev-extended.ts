// ======================================================
// KHAALI KAR DIYA GAYA (jaanbujh kar)
// ======================================================
// Pehle yahan Krutidev ke special akshar "AltGr + letter" par rakhe gaye the
// (u -> Å, n -> ³, m -> ¥ ...). Ye keys asli Krutidev me hoti hi nahi — maine
// khud choose ki thi, isliye user galat sikhta. Asli Krutidev me ye sab akshar
// Alt + Numpad code se bante hain (dekho: krutidev-altcodes.ts), aur site ab
// wahi dikhati/sikhati hai.
//
// Export ka naam isliye rakha hai ki agar koi purani file ise import kare to
// site na tute; map khaali hai, to koi galat key kaam nahi karegi.
export const KRUTI_EXTENDED_KEYMAP: Record<string, string> = {};