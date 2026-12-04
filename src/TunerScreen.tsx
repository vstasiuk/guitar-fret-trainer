import { useEffect, useRef, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { AppState, PermissionsAndroid, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Language } from './music';
import { PitchStabilizer, tuning, tuningReading } from './tuner';
import { tunerTranslations } from './tunerTranslations';

type TunerModule = {
  start(): Promise<void>;
  setTarget(frequency: number): Promise<void>;
  stop(): Promise<void>;
  requestPermission(): Promise<boolean>;
  addListener(event: 'onPitch', callback: (event: { frequency: number; level?: number; failed?: boolean }) => void): { remove(): void };
};
const tuner = requireOptionalNativeModule<TunerModule>('GuitarTuner');
const audio = requireOptionalNativeModule<{play(pitch: number): Promise<void>; stop(): Promise<void>}>('GuitarAudio');

export function TunerScreen({ language }: { language: Language }) {
  const text = tunerTranslations[language];
  const [selected, setSelected] = useState<number>();
  const [frequency, setFrequency] = useState(0);
  const [level, setLevel] = useState<number | null>(null);
  const lastFrame = useRef(0);
  const stabilizer = useRef(new PitchStabilizer());
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'denied'|'error'>();
  const generation = useRef(0);
  const mounted = useRef(false);
  const listening = useRef(false);
  const requesting = useRef(false);
  const reading = tuningReading(frequency, selected);
  const target = reading?.target ?? tuning.find(s => s.number === selected);
  const stop = async () => {
    generation.current++;
    listening.current = false;
    stabilizer.current.reset();
    if (mounted.current) { setActive(false); setFrequency(0); setLevel(null); setBusy(false); }
    await tuner?.stop().catch(() => {});
    await audio?.stop().catch(() => {});
  };
  useEffect(() => {
    mounted.current = true;
    const subscription = tuner?.addListener('onPitch', ({ frequency, level, failed }) => {
      if (!listening.current) return;
      if (failed) { void stop(); setError('error'); return; }
      lastFrame.current = Date.now();
      setFrequency(stabilizer.current.push(frequency));
      setLevel(typeof level === 'number' && Number.isFinite(level) ? Math.max(0, level) : null);
    });
    const lifecycle = AppState.addEventListener('change', state => {
      if (state !== 'active' && !requesting.current) void stop();
    });
    const watchdog = setInterval(() => {
      if (listening.current && Date.now() - lastFrame.current > 2500) {
        void stop();
        setError('error');
      }
    }, 500);
    return () => {
      clearInterval(watchdog);
      mounted.current = false;
      subscription?.remove(); lifecycle.remove(); void stop();
    };
  }, []);
  useEffect(() => {
    stabilizer.current.reset();
    setFrequency(0);
    void tuner?.setTarget(tuning.find(s => s.number === selected)?.frequency ?? 0).catch(() => {});
  }, [selected]);
  const start = async () => {
    if (!tuner) return;
    const token = ++generation.current;
    setBusy(true); setError(undefined);
    try {
      await audio?.stop();
      requesting.current = true;
      const allowed = Platform.OS === 'android'
        ? await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO) === PermissionsAndroid.RESULTS.GRANTED
        : await tuner.requestPermission();
      requesting.current = false;
      if (token !== generation.current || !mounted.current || AppState.currentState === 'background') return;
      if (!allowed) { setError('denied'); return; }
      lastFrame.current = Date.now();
      listening.current = true;
      stabilizer.current.reset();
      await tuner.setTarget(tuning.find(s => s.number === selected)?.frequency ?? 0);
      if (token !== generation.current || !mounted.current) return;
      await tuner.start();
      if (token !== generation.current || !mounted.current) { await tuner.stop(); return; }
      if (listening.current) setActive(true);
    } catch { if (mounted.current && token === generation.current) { listening.current = false; setError('error'); } }
    finally { requesting.current = false; if (mounted.current && token === generation.current) setBusy(false); }
  };
  const reference = async () => {
    if (!target) return;
    await stop();
    if (mounted.current) await audio?.play(target.openPitch).catch(() => setError('error'));
  };
  const offset = Math.max(-50, Math.min(50, reading?.cents ?? 0));
  const accent = reading?.tuned ? '#83E5A8' : '#F1C36E';
  const db = level === null ? -80 : Math.max(-80, 20 * Math.log10(Math.max(level, 0.0001)));
  const meter = Math.max(0, Math.min(100, (db + 80) * 100 / 80));
  return <View style={styles.panel}>
    <Text style={styles.muted}>{text.standard} · A4 = 440 Hz</Text>
    <View style={styles.row}>
      {[true,false].map(auto => <Pressable key={String(auto)} accessibilityRole="button" accessibilityState={{selected: auto === (selected === undefined)}} onPress={() => setSelected(auto ? undefined : target?.number ?? 6)} style={[styles.choice, auto === (selected === undefined) && styles.selected]}><Text style={styles.label}>{auto ? text.auto : text.manual}</Text></Pressable>)}
    </View>
    <Text style={styles.note}>{target ? target.name + target.octave : '—'}</Text>
    <Text style={styles.muted}>{reading ? frequency.toFixed(2) + ' Hz' : target ? target.frequency.toFixed(2) + ' Hz' : '— Hz'}</Text>
    <View style={styles.scale}>
      <View style={styles.centerBand}/>
      {Array.from({length: 11}, (_, i) => <View key={i} style={[styles.tick, {left: `${i * 10}%`, height: i % 5 === 0 ? 20 : 10}]}/>)}
      {reading && <View style={[styles.needle, {left: `${offset + 50}%`, backgroundColor: accent}]}/>}
    </View>
    <View style={styles.scaleLabels}>{['−50','−25','0','+25','+50'].map(n => <Text key={n} style={styles.muted}>{n}</Text>)}</View>
    <Text style={[styles.status, {color: reading ? accent : '#F4F0DC'}]}>{reading ? `${reading.cents > 0 ? '+' : ''}${reading.cents.toFixed(0)} ¢ · ${reading.tuned ? text.tuned : reading.cents < 0 ? text.low : text.high}` : text.waiting}</Text>
    <View style={styles.row}>{tuning.map(s => <Pressable key={s.number} accessibilityRole="button" accessibilityLabel={`${s.number} · ${s.name}${s.octave}`} accessibilityState={{selected: target?.number === s.number}} onPress={() => setSelected(s.number)} style={[styles.string, target?.number === s.number && styles.selected]}><Text style={styles.muted}>{s.number}</Text><Text style={styles.label}>{s.name}{s.octave}</Text></Pressable>)}</View>
    <Pressable disabled={!tuner || busy} accessibilityRole="button" onPress={() => void (active ? stop() : start())} style={[styles.action, (!tuner || busy) && {opacity: 0.5}]}><Text style={styles.label}>{active ? text.stop : text.start}</Text></Pressable>
    <Pressable disabled={!target || !audio || busy} accessibilityRole="button" onPress={() => void reference()} style={[styles.choice, (!target || !audio || busy) && {opacity: 0.5}]}><Text style={styles.label}>{text.reference}</Text></Pressable>
    {active && <View style={{gap: 6}}>
      <Text style={styles.muted}>{text.signal} · {level === null ? '—' : `${Math.round(db)} dBFS`}</Text>
      <View style={styles.meter}><View style={[styles.meterFill, {width: `${meter}%`}]}/></View>
      <Text style={styles.muted}>{level === null ? text.connecting : level < 0.0005 ? text.quiet : !reading ? text.noPitch : text.signalFound}</Text>
    </View>}
    <Text style={styles.muted}>{!tuner ? text.unavailable : error ? text[error] : text.privacy}</Text>
  </View>;
}
const styles = StyleSheet.create({
  meter: {height: 9, borderRadius: 5, backgroundColor: "#24463A", overflow: "hidden"},
  meterFill: {height: 9, backgroundColor: "#83E5A8"},
  panel: {backgroundColor:'#102E25', borderRadius:20, padding:16, gap:14},
  row:{flexDirection:'row',gap:6}, choice:{flexGrow:1, flexBasis:0, minHeight:48, padding:8, borderRadius:12, backgroundColor:'#24463A', alignItems:'center',justifyContent:'center'},
  selected:{backgroundColor:'#327D5B'}, label:{color:'#F5F0DA',fontSize:16,fontWeight:'700',textAlign:'center'},
  muted:{color:'#BACCBF',fontSize:13,textAlign:'center'}, note:{color:'#F5F0DA',fontWeight:'800',fontSize:64,textAlign:'center'},
  scale:{height:48,marginHorizontal:8,backgroundColor:'#24463A',borderRadius:8}, centerBand:{position:'absolute',left:'47%',width:'6%',height:'100%',backgroundColor:'#327D5B'},
  tick:{position:'absolute',bottom:0,width:1,backgroundColor:'#BACCBF'}, needle:{position:'absolute',height:48,width:4,borderRadius:2,marginLeft:-2},
  scaleLabels:{flexDirection:'row',justifyContent:'space-between'}, status:{fontSize:18,fontWeight:'700',textAlign:'center',minHeight:48},
  string:{flex:1,minHeight:52,alignItems:'center',justifyContent:'center',backgroundColor:'#24463A',borderRadius:10},
  action:{minHeight:52,backgroundColor:'#327D5B',borderRadius:12,alignItems:'center',justifyContent:'center',padding:10}
});
