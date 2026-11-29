import React from 'react';
import {StyleSheet,View} from 'react-native';
import type {FavoriteList} from '../../domain/favorites';
import {media} from '../../media';
import {colors} from '../../theme/tokens';
import {PhotoFrame} from '../discovery/components';

export function FavoriteListCover({list}: {list:FavoriteList}) {
  const ids=[...new Set(list.items.map(item=>item.cocktailId))].filter(id=>media[id]).slice(0,4);
  return <View aria-hidden style={styles.cover} testID="favorite-list-cover">
    {Array.from({length:4},(_,index)=>{
      const asset=media[ids[index]??''];
      return <View key={index} style={styles.tile}>
        <PhotoFrame asset={asset} locale="en" thumbnail decorative borderRadius={0}/>
      </View>;
    })}
  </View>;
}

const styles=StyleSheet.create({
  cover:{width:'100%',display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:2,backgroundColor:colors.background} as never,
  tile:{minWidth:0,backgroundColor:colors.raised},
});
