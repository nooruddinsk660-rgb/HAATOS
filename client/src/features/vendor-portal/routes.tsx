import { Route } from 'react-router-dom';
import { VendorHome, VendorFees, VendorListing, VendorExperiences, VendorSupport } from './Portal';
export const vendorRoutes = <><Route index element={<VendorHome />} /><Route path="fees" element={<VendorFees />} /><Route path="listing" element={<VendorListing />} /><Route path="experiences" element={<VendorExperiences />} /><Route path="support" element={<VendorSupport />} /></>;
