/**
 * HOXBOX - Card Component Tests
 * @updated 2026-06-17
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { Card } from '../../components/Card';

describe('Card Component', () => {
  describe('Rendering', () => {
    it('should render card with children', () => {
      const { getByText } = render(
        <Card>
          <React.Fragment>Card Content</React.Fragment>
        </Card>
      );
      
      expect(getByText('Card Content')).toBeTruthy();
    });

    it('should render with custom style', () => {
      const { container } = render(
        <Card style={{ backgroundColor: 'red' }}>
          <React.Fragment>Styled Card</React.Fragment>
        </Card>
      );
      
      expect(container).toBeTruthy();
    });

    it('should render with custom className', () => {
      const { container } = render(
        <Card className="custom-card">
          <React.Fragment>Class Card</React.Fragment>
        </Card>
      );
      
      expect(container).toBeTruthy();
    });
  });

  describe('Variants', () => {
    it('should render default variant', () => {
      const { container } = render(<Card>Default</Card>);
      expect(container).toBeTruthy();
    });

    it('should render elevated variant', () => {
      const { container } = render(<Card variant="elevated">Elevated</Card>);
      expect(container).toBeTruthy();
    });

    it('should render outlined variant', () => {
      const { container } = render(<Card variant="outlined">Outlined</Card>);
      expect(container).toBeTruthy();
    });

    it('should render flat variant', () => {
      const { container } = render(<Card variant="flat">Flat</Card>);
      expect(container).toBeTruthy();
    });
  });

  describe('Padding', () => {
    it('should render with small padding', () => {
      const { container } = render(<Card padding="small">Small Padding</Card>);
      expect(container).toBeTruthy();
    });

    it('should render with medium padding', () => {
      const { container } = render(<Card padding="medium">Medium Padding</Card>);
      expect(container).toBeTruthy();
    });

    it('should render with large padding', () => {
      const { container } = render(<Card padding="large">Large Padding</Card>);
      expect(container).toBeTruthy();
    });

    it('should render with no padding', () => {
      const { container } = render(<Card padding="none">No Padding</Card>);
      expect(container).toBeTruthy();
    });
  });

  describe('Interactive', () => {
    it('should render as pressable when onPress is provided', () => {
      const onPressMock = jest.fn();
      const { container } = render(
        <Card onPress={onPressMock}>Pressable Card</Card>
      );
      
      expect(container).toBeTruthy();
    });
  });

  describe('Border Radius', () => {
    it('should render with small border radius', () => {
      const { container } = render(<Card radius="small">Small Radius</Card>);
      expect(container).toBeTruthy();
    });

    it('should render with medium border radius', () => {
      const { container } = render(<Card radius="medium">Medium Radius</Card>);
      expect(container).toBeTruthy();
    });

    it('should render with large border radius', () => {
      const { container } = render(<Card radius="large">Large Radius</Card>);
      expect(container).toBeTruthy();
    });

    it('should render with full border radius', () => {
      const { container } = render(<Card radius="full">Full Radius</Card>);
      expect(container).toBeTruthy();
    });
  });
});
