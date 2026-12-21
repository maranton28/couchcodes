import React from 'react';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useApp } from '../context/AppContext';

const PROD_BANNER_ID = 'ca-app-pub-2557386505377056/8962277752'; // Replace with your AdMob Banner Ad Unit ID
const adUnitId = __DEV__ ? TestIds.BANNER : PROD_BANNER_ID;

export const AdBanner: React.FC = () => {
  const { userState } = useApp();

  if (userState.isPro) return null;

  return (
    <BannerAd
      unitId={adUnitId}
      size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      requestOptions={{
        requestNonPersonalizedAdsOnly: true,
      }}
    />
  );
};