import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { themedStyles } from './theme';
import {chordDegreeColor,chordDiagramFretCount,chordDiagramStart} from './chords';
import type {Shape} from './chords';
import type { StringNumber } from './music';
export function ChordDiagram({shape,fretLabel,activeString,degrees,startFret}:{shape:Shape;fretLabel:string;activeString?:StringNumber;degrees?:readonly (string | undefined)[];startFret?:number}) {
 const styles = useStyles();
 const base=startFret ?? chordDiagramStart(shape.frets);
 const width=Math.max(120,Math.min(216,useWindowDimensions().width-128)), step=width/5, height=152, row=height/chordDiagramFretCount;
 return <View accessible accessibilityLabel={shape.frets.map((f,i)=>`${['E','A','D','G','B','E'][i]}: ${f<0?'×':f}, ${shape.fingers[i]||''}${degrees?.[i] ? ', ' + degrees[i] : ''}`).join('; ')} style={styles.container}>
   <View style={{width,height:24,position:'relative'}}>
     {shape.frets.map((f,i)=> {
       const degree = degrees?.[i];
       return f === 0 && degree ? <View key={i} style={[styles.dot, { left: i*step-12, backgroundColor: chordDegreeColor(degree) }]}>
         <Text style={styles.formulaText}>○</Text>
       </View> : <Text key={i} style={[styles.marker,{left:i*step-12}]}>{f<0?'×':f===0?'○':''}</Text>;
     })}
   </View>
   <View style={{width,height,position:'relative'}}>
     <Text style={[styles.fret,{right:width+6}]}>{base} {fretLabel}</Text>
     {shape.frets.map((_,i)=><View key={i} style={[styles.string,{left:i*step,width:1+(5-i)*0.25,height},activeString===6-i && styles.activeString]}/>)}
     {Array.from({length:chordDiagramFretCount+1},(_,i)=><View key={i} style={[styles.line,{top:i*row,width,height:i===0&&base===1?4:1}]}/>)}
     {shape.barre&&<View style={[styles.barre,{left:shape.barre.from*step-12,top:(shape.barre.fret-base+0.5)*row-12,width:(shape.barre.to-shape.barre.from)*step+24}]}/>}
     {shape.frets.map((f,i)=> {
       if (f <= 0) return null;
       const degree = degrees?.[i];
       return <View key={i} style={[styles.dot, { left: i*step-12, top: (f-base+0.5)*row-12 },
         degree && { backgroundColor: chordDegreeColor(degree) }]}>
         <Text style={[styles.finger, degree && styles.formulaText]}>{shape.fingers[i]}</Text>
       </View>;
     })}
   </View>
   <View style={{width,height:24,position:'relative'}}>
     {['E','A','D','G','B','E'].map((s,i)=><Text key={i} style={[styles.marker,{left:i*step-12}]}>{s}</Text>)}
   </View>
 </View>;
}
const useStyles = themedStyles(palette => StyleSheet.create({
 container:{alignItems:'center',paddingVertical:12,paddingHorizontal:22},
 marker:{position:'absolute',width:24,textAlign:'center',color:palette.secondary,fontSize:15,fontWeight:'600'},
 string:{position:'absolute',backgroundColor:palette.secondary},
 activeString:{backgroundColor:palette.accent,width:3},
 line:{position:'absolute',backgroundColor:palette.secondary},
 dot:{position:'absolute',width:24,height:24,borderRadius:12,backgroundColor:palette.accent,alignItems:'center',justifyContent:'center'},
 barre:{position:'absolute',height:24,borderRadius:12,backgroundColor:palette.accent},
 formulaText:{color:'#FFFFFF',fontWeight:'700'},
 finger:{color:palette.onAccent,fontWeight:'700',fontSize:13},
 fret:{position:'absolute',right:0,top:7,color:palette.secondary,fontSize:12,textAlign:'right',width:36},
}));
